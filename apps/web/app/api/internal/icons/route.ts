import { getDb, flush } from "@/db/client";
import { revalidateCatalog } from "@/lib/catalog";
import { convertStoredSvgs, refreshIcons } from "@/lib/icons";
import { authorized } from "@/lib/internal-auth";

// Vercel: the longest a function may run on the free plan (with fluid compute).
export const maxDuration = 300;

// Finds icons for one batch of servers, most popular first; call until `remaining` is 0. Run after each sync.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    // ?convert-svg=1: one-off, redraws icons stored as SVG before they were converted on the way in.
    const db = await getDb();
    const q = new URL(req.url).searchParams;
    // ?retry-missing=1: first send every initials-tile item back through the lookup.
    const result = q.get("convert-svg") ? await convertStoredSvgs(db) : await refreshIcons(db, 200, q.has("retry-missing"));
    revalidateCatalog();
    await flush();
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
