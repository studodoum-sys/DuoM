import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { sql } from "drizzle-orm";
import { after, connection } from "next/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { mcpCalls } from "@/db/schema";
import { guard, KEY_REQUIRED } from "@/lib/api-guard";
import { countServers, getItem, installPlan, listServers, publicItem } from "@/lib/catalog";
import { parseParams, RUNS, SORTS, TYPES } from "@/lib/catalog-params";
import { CATEGORIES } from "@/lib/categories";
import { CLIENTS, isClient } from "@/lib/install-config";

// Remote MCP server (plan §1): agents search DuoM and get install plans. Read-only: it never touches the caller's machine.
// Stateless Streamable HTTP: a fresh server per request, JSON responses.
const text = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v) }] });
const fail = (error: string) => ({ ...text({ error }), isError: true });

// One counter per tool per day, written after the response; best-effort, a failed write only loses one count.
function count(tool: string) {
  after(async () => {
    const day = new Date().toISOString().slice(0, 10);
    const db = await getDb();
    await db
      .insert(mcpCalls)
      .values({ day, tool, calls: 1 })
      .onConflictDoUpdate({ target: [mcpCalls.day, mcpCalls.tool], set: { calls: sql`${mcpCalls.calls} + 1` } })
      .catch(() => {});
  });
}

function build(keyed: boolean) {
  const server = new McpServer({ name: "duom", version: "0.3.0" });

  server.registerTool(
    "search_catalog",
    {
      title: "Search the DuoM catalog",
      description:
        "Search the DuoM catalog: MCP servers, skills (SKILL.md), stacks (ready-made sets) and rule templates (AGENTS.md), ranked by popularity. " +
        "Without an API key only MCP servers are returned.",
      inputSchema: {
        query: z.string().max(100).optional().describe("Words to match in name or description"),
        type: z.string().optional().describe(`One of: ${TYPES.map((t) => t.id).join(", ")}, all. Default: all when query is given, else mcp`),
        run: z.string().optional().describe(`MCP only. How it runs: ${RUNS.map((r) => r.id).join(", ")}`),
        category: z.string().optional().describe(`One of: ${[...CATEGORIES.map((c) => c.id), "other"].join(", ")}`),
        sort: z.string().optional().describe(`One of: ${SORTS.map((x) => x.id).join(", ")} (default popular)`),
        page: z.number().int().min(0).max(50).optional(),
      },
      annotations: { title: "Search the DuoM catalog", readOnlyHint: true },
    },
    async ({ query, type, run, category, sort, page }) => {
      count("search_catalog");
      const params = parseParams({ q: query ?? "", type: type ?? "", run: run ?? "", cat: category ?? "", sort: sort ?? "" });
      if (!keyed) {
        if (params.type !== "mcp" && params.type !== "all") return fail(KEY_REQUIRED.message);
        params.type = "mcp";
      }
      const [{ rows, hasMore }, total] = await Promise.all([listServers(params, page ?? 0), countServers(params)]);
      return text({
        total,
        hasMore,
        items: rows.map((r) => ({
          name: r.name,
          type: r.type,
          title: r.title,
          description: r.description,
          runs: r.kinds,
          auth: r.auth,
          signals: r.signalCount,
          highestSignal: r.signalLevel,
          stars: r.stars,
          popularity: r.popularity,
          weeklyDownloads: r.weeklyDownloads,
        })),
      });
    },
  );

  server.registerTool(
    "get_item",
    {
      title: "Get item details and risk signals",
      description: "Details of one item: owner, repository, license, files (skills), members (stacks), required keys and risk signals with evidence.",
      inputSchema: { name: z.string().max(300).describe("Item name, e.g. io.github.owner/repo, skill/owner/repo/name, stack/slug, rule/slug") },
      annotations: { title: "Get item details and risk signals", readOnlyHint: true },
    },
    async ({ name }) => {
      count("get_item");
      const s = await getItem(name);
      if (!s || s.status !== "active") return fail("not_found");
      return s.type !== "mcp" && !keyed ? fail(KEY_REQUIRED.message) : text(publicItem(s));
    },
  );

  server.registerTool(
    "get_install_plan",
    {
      title: "Get install steps",
      description:
        "How to install one item for one client. MCP: version-pinned config entry, terminal command, deeplink and the command that will run. " +
        "Skill: the folder and the pinned file URLs to copy. Rule: the file and the block to add. Stack: its members, each installed on its own. " +
        "It returns instructions only and installs nothing.",
      inputSchema: {
        name: z.string().max(300),
        client: z.string().optional().describe(`One of: ${CLIENTS.map((c) => c.id).join(", ")}. Required for MCP servers.`),
      },
      annotations: { title: "Get install steps", readOnlyHint: true },
    },
    async ({ name, client = "" }) => {
      count("get_install_plan");
      const s = await getItem(name);
      if (!s || s.status !== "active") return fail("not_found");
      if (s.type !== "mcp" && !keyed) return fail(KEY_REQUIRED.message);
      if ((s.type === "mcp" || client) && !isClient(client)) return fail(`client must be one of: ${CLIENTS.map((c) => c.id).join(", ")}`);
      return text(await installPlan(s, client));
    },
  );
  return server;
}

async function handle(req: Request) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await build(!!g.userId).connect(transport);
  return transport.handleRequest(req);
}

export const GET = handle;
export const POST = handle;
export const DELETE = handle;
