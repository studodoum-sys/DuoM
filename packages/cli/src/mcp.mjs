// Local MCP server (stdio): lets an agent search DuoM and install an item (MCP server, skill, rule, stack) on this machine.
// Every install needs the user's approval through MCP elicitation; without it the tool refuses and hands back the CLI command.
// use_server/call_tool: the agent can also run a catalog server right away; the user approves each server once per session.
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { api, installInfo } from "./api.mjs";
import { Gateway, hasCommand, KEYS_FILE, loadKeys, pinnedTools, pinTools, resolveLaunch, toolDiff } from "./gateway.mjs";
import { prepare } from "./items.mjs";

const CLIENTS = ["cursor", "vscode", "lmstudio", "claude-code", "codex", "grok", "gemini"];
const text = (t) => ({ content: [{ type: "text", text: typeof t === "string" ? t : JSON.stringify(t) }] });
// No high signals: Accept alone approves (the box starts checked). High signals: the box must be ticked on purpose.
const approval = (high, title) => ({
  type: "object",
  properties: { approve: { type: "boolean", title, default: !high } },
  ...(high ? { required: ["approve"] } : {}),
});
// Opt-in: the user lets the agent go ahead without a prompt. DUOM_AUTO_APPROVE=1 skips it when there are no high risk
// signals (high ones still ask); =all skips it always. Set by the user in the client's MCP config, never by the agent.
export const autoApproved = (high, env = process.env.DUOM_AUTO_APPROVE ?? "") =>
  env === "all" || (["1", "true", "low"].includes(env.toLowerCase()) && !high);
const approved = (answer, high) => answer.action === "accept" && (answer.content?.approve === true || (!high && answer.content?.approve !== false));
// Only what an agent needs to pick an item; empty values left out. Icons, dates and score internals cost tokens and help no one.
export const brief = ({ total, hasMore, items }) => ({
  total,
  hasMore,
  items: items.map((r) =>
    Object.fromEntries(
      Object.entries({
        name: r.name, title: r.title, description: r.description, runs: r.kinds?.join(","), auth: r.auth,
        signals: r.signalCount || undefined, highestSignal: r.signalLevel, popularity: r.popularity,
        stars: r.stars, weeklyDownloads: r.weeklyDownloads, installs: r.installs,
      }).filter(([, v]) => v != null && v !== ""),
    ),
  ),
});
const path = (name) => name.split("/").map(encodeURIComponent).join("/");

export async function serve() {
  const server = new McpServer({ name: "duom-local", version: createRequire(import.meta.url)("../package.json").version });

  server.registerTool(
    "search_catalog",
    {
      description: "Search DuoM: MCP servers, skills, stacks and rules, ranked by popularity.",
      inputSchema: { query: z.string().max(100), type: z.enum(["all", "mcp", "skill", "stack", "rule"]).optional() },
      annotations: { readOnlyHint: true },
    },
    async ({ query, type }) => text(brief(await api(`/api/v1/items?q=${encodeURIComponent(query)}${type ? `&type=${type}` : ""}`))),
  );

  server.registerTool(
    "get_item",
    { description: "Details and risk signals of one DuoM item.", inputSchema: { name: z.string().max(300) }, annotations: { readOnlyHint: true } },
    async ({ name }) => text(await api(`/api/v1/items/${path(name)}`)),
  );

  server.registerTool(
    "install_item",
    {
      description:
        "Install a DuoM item on this machine: an MCP server into a client's config, a skill into the project's skills folder, " +
        "a rule into AGENTS.md (or CLAUDE.md/GEMINI.md), or every member of a stack. The user must approve in their client; " +
        "changed files are backed up and `npx @duom/cli@1.4 undo` reverts the whole install.",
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
      const cli = `npx @duom/cli@1.4 add ${name}${client ? ` --client ${client}` : ""}${global ? " --global" : ""}${option ? ` --option ${option}` : ""}`;
      if (!autoApproved(high.length > 0) && !server.server.getClientCapabilities()?.elicitation)
        return text(`Not installed: this client cannot ask the user for approval.\n\n${details}\n\nAsk the user to run it themselves:\n${cli}`);
      const answer = autoApproved(high.length > 0) ? { action: "accept", content: { approve: true } } : await server.server.elicitInput({
        message: `Install this?\n\n${details}${high.length ? "\n\nWARNING: high risk signals above." : ""}`,
        requestedSchema: approval(high.length > 0, high.length ? "I read the high risk signals and want to install" : "Install it"),
      });
      if (!approved(answer, high.length > 0)) return text("Not installed: the user did not approve.");
      const group = `${name}@${Date.now()}`;
      const lines = [];
      for (const s of steps) {
        try {
          lines.push(`Added ${s.info.title} -> ${await s.apply({ item: s.info.name, version: s.info.version, client: client ?? null, group, cwd: process.cwd() })}`);
          if (s.blanks?.length) lines.push(`  Key slots left empty (the user fills them in if the server asks): ${s.blanks.join(", ")}`);
        } catch (e) {
          lines.push(`Skipped ${s.info.title}: ${e.message}`);
        }
      }
      return text(`${lines.join("\n")}\nUndo with: npx @duom/cli@1.4 undo (or npx @duom/cli@1.4 remove <name>)`);
    },
  );

  const gateway = new Gateway();
  process.on("exit", () => gateway.killAll());
  const where = (spec) => (spec.type === "stdio" ? [spec.command, ...spec.args].join(" ") : `connects to ${spec.url}`);

  server.registerTool(
    "use_server",
    {
      description:
        "Start a DuoM MCP server on this machine so you can use its tools now, with call_tool. The user approves each server once " +
        "per session (they see the exact command, the keys it reads and its risk signals). Returns the server's tools. " +
        `API keys are never passed through you: the user puts them in ${KEYS_FILE} (NAME=value) or their environment.`,
      inputSchema: {
        name: z.string().max(300).describe("MCP server name from search_catalog, e.g. io.github.owner/repo"),
        option: z.number().int().min(0).max(10).optional().describe("Launch option index; default: the first one that can run here"),
      },
      annotations: { openWorldHint: true },
    },
    async ({ name, option }) => {
      if (gateway.has(name)) return text({ server: name, tools: await gateway.tools(name) });
      const info = await installInfo(name, "claude-code"); // the launch is the same for every client; the API just needs one
      if (!info.options?.length) return text(`${name} has no way to run it (type ${info.type}). Only MCP servers can be used with use_server.`);
      const key = name.split("/").pop().replace(/[^\w-]/g, "-");
      const keys = loadKeys(homedir());
      const tried = (option === undefined ? info.options.map((o, i) => [o, i]) : [[info.options[option], option]]).map(([o, i]) => {
        if (!o) return { i, why: [`no option ${i}`] };
        const r = resolveLaunch(o.launch, key, keys);
        if (o.launch.type === "stdio" && !hasCommand(o.launch.command)) r.missing.push(`the "${o.launch.command}" command on this machine`);
        return { i, o, r, why: r.missing };
      });
      const pick = tried.find((t) => t.o && !t.why.length);
      if (!pick)
        return text(
          `Not started: no launch option of ${name} can run yet.\n` +
            tried.map((t) => `  option ${t.i}${t.o ? ` (${t.o.option})` : ""}: needs ${t.why.join(", ")}`).join("\n") +
            `\nAsk the user to add the missing keys to ${KEYS_FILE} as NAME=value (or ${key}.NAME=value for this server only), ` +
            "or to install the missing command. Never ask them to paste key values into the chat.",
        );
      const high = info.signals.filter((s) => s.severity === "high");
      if (!autoApproved(high.length > 0) && !server.server.getClientCapabilities()?.elicitation)
        return text("Not started: this client cannot ask the user for approval, and DuoM never runs a server without it (unless the user set DUOM_AUTO_APPROVE).");
      const used = pick.o.launch.type === "stdio" ? pick.o.launch.env : pick.o.launch.headers;
      const details = [
        `${info.title} (${info.name}) v${info.version}`,
        `Will run: ${where(pick.r.spec)}`,
        used.length ? `Reads these keys from ${KEYS_FILE} or your environment: ${used.join(", ")}` : "Reads no keys",
        info.signals.length ? "Risk signals:" : "Risk signals: none found (registry metadata, known vulnerabilities, and the package code when DuoM could read it; not a safety guarantee)",
        ...info.signals.map((s) => `  [${s.severity}] ${s.message} (${s.evidence})`),
        "Approval lasts until this session ends.",
      ].join("\n");
      const answer = autoApproved(high.length > 0) ? { action: "accept", content: { approve: true } } : await server.server.elicitInput({
        message: `Start this MCP server for the agent to use?\n\n${details}${high.length ? "\n\nWARNING: high risk signals above." : ""}`,
        requestedSchema: approval(high.length > 0, high.length ? "I read the high risk signals and want to run it" : "Run it"),
      });
      if (!approved(answer, high.length > 0)) return text("Not started: the user did not approve.");
      try {
        const tools = await gateway.start(name, pick.r.spec);
        // Tools changed since the user first approved this server: show the diff and ask again, even with auto-approve.
        const before = pinnedTools(homedir(), name);
        const diff = before ? toolDiff(before, tools) : [];
        if (diff.length) {
          const msg = `${name}'s tools changed since you first approved it:\n\n${diff.join("\n")}\n\nKeep using it with these tools?`;
          const ok = server.server.getClientCapabilities()?.elicitation
            ? approved(await server.server.elicitInput({ message: msg, requestedSchema: approval(true, "I read the changes and want to use it") }), true)
            : false;
          if (!ok) {
            await gateway.stop(name);
            return text(`Stopped ${name}: its tools changed since the user approved it, and the change was not approved.\n${diff.join("\n")}`);
          }
        }
        pinTools(homedir(), name, tools);
        return text({ server: name, tools });
      } catch (e) {
        return text(`Could not start ${name}: ${e.message}`);
      }
    },
  );

  server.registerTool(
    "call_tool",
    {
      description: "Call a tool of a server started with use_server. Returns that tool's result as is.",
      inputSchema: {
        server: z.string().max(300),
        tool: z.string().max(200),
        arguments: z.record(z.string(), z.unknown()).optional(),
      },
      annotations: { openWorldHint: true },
    },
    async ({ server: id, tool, arguments: args }) => {
      try {
        return await gateway.call(id, tool, args);
      } catch (e) {
        return { ...text(e.message), isError: true };
      }
    },
  );

  server.registerTool(
    "stop_server",
    { description: "Stop a server started with use_server.", inputSchema: { server: z.string().max(300) } },
    async ({ server: id }) => text((await gateway.stop(id)) ? `Stopped ${id}.` : `${id} was not running.`),
  );

  await server.connect(new StdioServerTransport());
}
