import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { connection } from "next/server";
import { z } from "zod";
import { guard, KEY_REQUIRED, tooLarge } from "@/lib/api-guard";
import { cappedBody, jsonArrayLength } from "@/lib/body";
import { countServers, getItem, installPlan, listServers, publicItem } from "@/lib/catalog";
import { parseParams, RUNS, SORTS, TYPES } from "@/lib/catalog-params";
import { auditServers } from "@/lib/audit";
import { CATEGORIES } from "@/lib/categories";
import { count } from "@/lib/count";
import { CLIENTS, isClient } from "@/lib/install-config";
import { urlKey } from "../../../../packages/cli/src/mcp-config.mjs";

// Remote MCP server (plan §1): agents search DuoM and get install plans. Read-only: it never touches the caller's machine.
// Stateless Streamable HTTP: a fresh server per request, JSON responses.
const text = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v) }] });
const fail = (error: string) => ({ ...text({ error }), isError: true });

// Read by the assistant when it connects, before it knows any tool: without it Claude Code never thought of a check when
// someone added a server (0 of 7 tries, 7 of 7 with it). Only what each tool is for, and under 2,048 characters (older
// Claude Code cuts there).
const INSTRUCTIONS = `DuoM checks MCP servers for risks and helps to find new ones. Read-only: it installs and changes nothing.

- check_servers: when the user adds, installs or updates an MCP server, or asks whether their MCP servers are safe. Gives risk signals, known vulnerabilities and packages reported as malware, by package or address. It needs only names, versions and addresses, never keys.
- search_catalog, then get_item: when the user looks for an MCP server for a job (a database, a browser, GitHub, files) or wants to compare some.
- get_install_plan: the setup for one tool, once the user has chosen a server.

No signals does not mean that a server is safe.`;

function build(keyed: boolean) {
  const server = new McpServer({ name: "duom", version: "0.5.0" }, { instructions: INSTRUCTIONS });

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

  server.registerTool(
    "check_servers",
    {
      title: "Check MCP servers for risks",
      description:
        "Risk signals and known vulnerabilities of MCP servers someone already uses, looked up by package or address. " +
        "Send only the keys and versions: never environment values, headers, query strings, other arguments or an address with a token in it.",
      inputSchema: {
        servers: z
          .array(
            z.object({
              key: z.string().max(310).describe(
                  "What the config runs. npx, bunx or pnpm dlx: npm:<package>. uvx or pipx run: pypi:<package>. docker run: oci:<image without tag>. " +
                    "A remote address: url:<host/path>. npx mcp-remote <address>: send two, npm:mcp-remote with its version and url:<host/path>",
                ),
              version: z.string().max(60).optional().describe("Exact version, if the config pins one (after the last @, or == for PyPI)"),
            }),
          )
          .min(1)
          .max(50),
      },
      annotations: { title: "Check MCP servers for risks", readOnlyHint: true },
    },
    async ({ servers }) => {
      count("check_servers");
      const results = await auditServers(servers.map((s) => ({ ...s, key: agentKey(s.key) })));
      return text({
        results: results.map(({ item, ...r }) => ({ ...r, inCatalog: !!item, ...(item && { name: item.name, title: item.title, page: item.url, highestSignal: item.level, signals: item.signals }) })),
        note: "vulns: null means not checked (no exact version, not npm or PyPI, or the vulnerability database did not answer). recent: when the given version came out, if that is less than 7 days ago; DuoM waits at least 7 days before it recommends a version. makerOnly: the advisories that only the package's maker has published so far; the public list (OSV) does not have them yet. makerSince: when each of those was published. release: the package's newest version; withdrawn means its maker marked it as no longer supported, and its vulns are filled in only for a package outside the catalog with no version given. No signals does not mean safe.",
      });
    },
  );
  return server;
}

// An agent writes keys by hand: the catalog's form is lower case, and an address loses its scheme, query and end slash.
const agentKey = (k: string) => {
  const key = k.trim();
  return /^url:/i.test(key) ? urlKey(key.slice(4)) : /^pypi:/i.test(key) ? key.toLowerCase().replaceAll("_", "-") : key.toLowerCase();
};

// One request may carry several calls, and the limit above counts requests: the SDK's own cap (100) would turn 30 a minute
// into 3,000 searches.
const MAX_CALLS = 5;

async function handle(req: Request) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const body = req.method === "POST" ? await cappedBody(req) : undefined;
  if (body === null) return tooLarge();
  if (body && jsonArrayLength(body) > MAX_CALLS)
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: `At most ${MAX_CALLS} calls in one request` } }, { status: 400 });
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await build(!!g.userId).connect(transport);
  return transport.handleRequest(new Request(req.url, { method: req.method, headers: req.headers, body }));
}

// No server-to-client stream: this server never sends anything on its own, and each open stream kept Cloud Run running
// (and billed) for the full 5-minute timeout. 405 is the spec's answer for "not offered"; clients carry on with POST.
export async function GET() {
  await connection();
  return new Response(null, { status: 405, headers: { allow: "POST, DELETE" } });
}
export const POST = handle;
export const DELETE = handle;
