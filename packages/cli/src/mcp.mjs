// Local MCP server (stdio): lets an agent search DUOM and install an item (MCP server, skill, rule, stack) on this machine.
// Every install needs the user's approval through MCP elicitation; without it the tool refuses and hands back the CLI command.
import { homedir } from "node:os";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { api } from "./api.mjs";
import { prepare } from "./items.mjs";

const CLIENTS = ["cursor", "vscode", "lmstudio", "claude-code", "codex", "grok", "gemini"];
const text = (t) => ({ content: [{ type: "text", text: typeof t === "string" ? t : JSON.stringify(t, null, 2) }] });
const path = (name) => name.split("/").map(encodeURIComponent).join("/");

export async function serve() {
  const server = new McpServer({ name: "duom-local", version: "0.2.0" });

  server.registerTool(
    "search_catalog",
    {
      description: "Search DUOM: MCP servers, skills, stacks and rules, ranked by popularity.",
      inputSchema: { query: z.string().max(100), type: z.enum(["all", "mcp", "skill", "stack", "rule"]).optional() },
      annotations: { readOnlyHint: true },
    },
    async ({ query, type }) => text(await api(`/api/v1/items?q=${encodeURIComponent(query)}${type ? `&type=${type}` : ""}`)),
  );

  server.registerTool(
    "get_item",
    { description: "Details and risk signals of one DUOM item.", inputSchema: { name: z.string().max(300) }, annotations: { readOnlyHint: true } },
    async ({ name }) => text(await api(`/api/v1/items/${path(name)}`)),
  );

  server.registerTool(
    "install_item",
    {
      description:
        "Install a DUOM item on this machine: an MCP server into a client's config, a skill into the project's skills folder, " +
        "a rule into AGENTS.md (or CLAUDE.md/GEMINI.md), or every member of a stack. The user must approve in their client; " +
        "changed files are backed up and `npx duom@1 undo` reverts the whole install.",
      inputSchema: {
        name: z.string().max(300).describe("Item name, e.g. io.github.owner/repo, skill/owner/repo/name, rule/nextjs, stack/nextjs-supabase"),
        client: z.enum(CLIENTS).optional().describe("Required for MCP servers and stacks that include them"),
        global: z.boolean().optional().describe("Skills: install for every project (home folder) instead of this project"),
        option: z.number().int().min(0).max(10).optional().describe("MCP install option index (0 = first)"),
      },
      annotations: { destructiveHint: false, openWorldHint: true },
    },
    async ({ name, client, global, option }) => {
      const steps = await prepare(name, client ?? "", { cwd: process.cwd(), home: homedir(), global, option: option ?? 0 });
      const details = steps.map((s) => s.text).join("\n\n");
      const high = steps.flatMap((s) => s.high);
      const cli = `npx duom@1 add ${name}${client ? ` --client ${client}` : ""}${global ? " --global" : ""}${option ? ` --option ${option}` : ""}`;
      if (!server.server.getClientCapabilities()?.elicitation)
        return text(`Not installed: this client cannot ask the user for approval.\n\n${details}\n\nAsk the user to run it themselves:\n${cli}`);
      const answer = await server.server.elicitInput({
        message: `Install this?\n\n${details}${high.length ? "\n\nWARNING: high risk signals above." : ""}`,
        requestedSchema: {
          type: "object",
          properties: { approve: { type: "boolean", title: high.length ? "I read the high risk signals and want to install" : "Install it" } },
          required: ["approve"],
        },
      });
      if (answer.action !== "accept" || answer.content?.approve !== true) return text("Not installed: the user did not approve.");
      const group = `${name}@${Date.now()}`;
      const lines = [];
      for (const s of steps) {
        try {
          lines.push(`Added ${s.info.title} -> ${await s.apply({ item: s.info.name, version: s.info.version, client: client ?? null, group })}`);
          if (s.blanks?.length) lines.push(`  The user must fill in: ${s.blanks.join(", ")}`);
        } catch (e) {
          lines.push(`Skipped ${s.info.title}: ${e.message}`);
        }
      }
      return text(`${lines.join("\n")}\nUndo with: npx duom@1 undo (or npx duom@1 remove <name>)`);
    },
  );

  await server.connect(new StdioServerTransport());
}
