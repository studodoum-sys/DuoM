import { eq, sql } from "drizzle-orm";
import { after, connection } from "next/server";
import { getDb } from "@/db/client";
import { items } from "@/db/schema";
import { badRequest, guard, hit, keyRequired, notFound, ok } from "@/lib/api-guard";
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
  // A stack's answer is only its member names, so it is open like MCP servers (the home page's one-line starter
  // install has no key); skill and rule members still ask for a key when the CLI fetches them.
  if (s.type !== "mcp" && s.type !== "stack" && !g.userId) return keyRequired();
  if ((s.type === "mcp" || client) && !isClient(client)) return badRequest(`client must be one of: ${CLIENTS.map((c) => c.id).join(", ")}`);
  // Counted without who: the address only keeps one machine from counting the same item twice an hour, in memory.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (hit(`inst:${ip}:${s.name}`, 1, 3_600_000))
    after(async () => (await getDb()).update(items).set({ duomInstalls: sql`${items.duomInstalls} + 1` }).where(eq(items.name, s.name)).catch(() => {}));
  return ok(await installPlan(s, client));
}
