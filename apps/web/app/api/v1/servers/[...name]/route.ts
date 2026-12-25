import { decodeSegment } from "@/lib/segment";
import { connection } from "next/server";
import { guard, notFound, ok } from "@/lib/api-guard";
import { getServer, publicItem } from "@/lib/catalog";
import { installOptions } from "@/lib/install-config";

// GET /api/v1/servers/{registry name}: details, risk signals and install options for every client.
export async function GET(req: Request, { params }: RouteContext<"/api/v1/servers/[...name]">) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const s = await getServer((await params).name.map(decodeSegment).join("/"));
  if (!s) return notFound();
  return ok({ ...publicItem(s), icon: s.icon, installOptions: installOptions(s.serverJson) });
}
