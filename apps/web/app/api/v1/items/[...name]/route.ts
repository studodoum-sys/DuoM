import { decodeSegment } from "@/lib/segment";
import { connection } from "next/server";
import { guard, keyRequired, notFound, ok } from "@/lib/api-guard";
import { getItem, publicItem } from "@/lib/catalog";
import { installOptions } from "@/lib/install-config";

// GET /api/v1/items/{name}: one item of any type (skill/owner/repo/name, stack/slug, rule/slug or an MCP registry name).
export async function GET(req: Request, { params }: RouteContext<"/api/v1/items/[...name]">) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const s = await getItem((await params).name.map(decodeSegment).join("/"));
  if (!s || s.status !== "active") return notFound();
  if (s.type !== "mcp" && !g.userId) return keyRequired();
  return ok({ ...publicItem(s), ...(s.serverJson && { installOptions: installOptions(s.serverJson) }) });
}
