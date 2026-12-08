import { connection } from "next/server";
import { guard, keyRequired, ok } from "@/lib/api-guard";
import { countServers, listServers } from "@/lib/catalog";
import { parseParams } from "@/lib/catalog-params";

// GET /api/v1/items?type=mcp|skill|stack|rule|all&q=&cat=&sort=popular|updated|new&page=0
// With q and no type, every type is searched (MCP servers only without an API key). run= and all=1 apply to MCP servers only.
export async function GET(req: Request) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const params = parseParams(sp);
  if (!g.userId) {
    if (params.type !== "mcp" && params.type !== "all") return keyRequired();
    params.type = "mcp";
  }
  const page = Math.min(Math.max(0, Math.floor(Number(sp.page) || 0)), 500);
  const [{ rows, hasMore }, total] = await Promise.all([listServers(params, page), countServers(params)]);
  return ok({ total, page, hasMore, type: params.type, items: rows });
}
