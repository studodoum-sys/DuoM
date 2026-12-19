import { sql } from "drizzle-orm";
import { getAccountsDb, getDb } from "@/db/client";
import { rankRepos, revalidateCatalog } from "@/lib/catalog";
import { reportError } from "@/lib/error-mail";
import { authorized } from "@/lib/internal-auth";

// Called after jobs that ran outside Vercel (scripts/job.ts in GitHub Actions): only the site's own cache can be cleared
// from here. Cheap on purpose: the heavy work used none of Vercel's function CPU.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  // The jobs changed popularity: the "Popular" order follows before the lists refresh. If ranking fails, the lists still refresh.
  await rankRepos(await getDb()).catch((e) => reportError(e, { routePath: "/api/internal/revalidate", routeType: "route" }));
  revalidateCatalog();
  // Supabase's free plan pauses a project after a week without use: the daily job keeps it awake.
  await (await getAccountsDb()).execute(sql`select 1`).catch(() => {});
  return Response.json({ ok: true });
}
