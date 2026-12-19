import { sql } from "drizzle-orm";
import { getAccountsDb, getDb } from "@/db/client";
import { rankRepos, revalidateCatalog } from "@/lib/catalog";
import { authorized } from "@/lib/internal-auth";

// Called after jobs that ran outside Vercel (scripts/job.ts in GitHub Actions): only the site's own cache can be cleared
// from here. Cheap on purpose: the heavy work used none of Vercel's function CPU.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  await rankRepos(await getDb()); // the jobs changed popularity: the "Popular" order follows before the lists refresh
  revalidateCatalog();
  // Supabase's free plan pauses a project after a week without use: the daily job keeps it awake.
  await (await getAccountsDb()).execute(sql`select 1`).catch(() => {});
  return Response.json({ ok: true });
}
