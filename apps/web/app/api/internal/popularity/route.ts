import { getDb, flush } from "@/db/client";
import { revalidateCatalog } from "@/lib/catalog";
import { authorized } from "@/lib/internal-auth";
import { recheckAll, recheckDownloads, refreshPopularity, rescorePopularity } from "@/lib/popularity";

// Vercel: the longest a function may run on the free plan (with fluid compute).
export const maxDuration = 300;

// Refreshes one batch; call until `remaining` is 0. Run after each sync. ?rescore=1 recomputes all scores from stored numbers.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    const db = await getDb();
    const q = new URL(req.url).searchParams;
    // ?recheck=1: first mark every server with 1K+ weekly downloads due again (after the download rules change).
    if (q.has("recheck")) await recheckDownloads(db);
    // ?all=1: every MCP server due again (first run with a GitHub token).
    if (q.has("all")) await recheckAll(db);
    const result = q.has("rescore") ? await rescorePopularity(db) : await refreshPopularity(db);
    revalidateCatalog();
    await flush();
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
