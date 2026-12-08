import { connection } from "next/server";
import { badRequest, guard, keyRequired, notFound, ok } from "@/lib/api-guard";
import { getItem, installPlan } from "@/lib/catalog";
import { CLIENTS, isClient } from "@/lib/install-config";

// GET /api/v1/install/{item name}?client=cursor: what `npx @duom/cli add` and agents need to install one item.
// MCP servers need a client; skills and rules default to the cross-tool locations (.agents/skills, AGENTS.md).
export async function GET(req: Request, { params }: RouteContext<"/api/v1/install/[...name]">) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const client = new URL(req.url).searchParams.get("client") ?? "";
  const s = await getItem((await params).name.map(decodeURIComponent).join("/"));
  if (!s || s.status !== "active") return notFound();
  if (s.type !== "mcp" && !g.userId) return keyRequired();
  if ((s.type === "mcp" || client) && !isClient(client)) return badRequest(`client must be one of: ${CLIENTS.map((c) => c.id).join(", ")}`);
  return ok(await installPlan(s, client));
}
