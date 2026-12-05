import { connection } from "next/server";
import { guard, ok } from "@/lib/api-guard";
import { countServers, listServers } from "@/lib/catalog";
import { parseParams } from "@/lib/catalog-params";

// MCP servers only; /api/v1/items covers every type.
// GET /api/v1/servers?q=&run=npx|uvx|docker|remote&cat=&sort=popular|updated|new&all=1&page=0
export async function GET(req: Request) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const params = parseParams({ ...sp, type: "mcp" });
  const page = Math.min(Math.max(0, Math.floor(Number(sp.page) || 0)), 500);
  const [{ rows, hasMore }, total] = await Promise.all([listServers(params, page), countServers(params)]);
  return ok({ total, page, hasMore, servers: rows });
}
