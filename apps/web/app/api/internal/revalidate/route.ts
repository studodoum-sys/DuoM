import { sql } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { revalidateCatalog } from "@/lib/catalog";
import { authorized } from "@/lib/internal-auth";

// Called after jobs that ran outside Vercel (scripts/job.ts in GitHub Actions): only the site's own cache can be cleared
// from here. Cheap on purpose: the heavy work used none of Vercel's function CPU.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  revalidateCatalog();
  // Flags of a review or reply that is gone: nobody sees them any more, and they hold the address of whoever flagged it.
  // Also keeps the database awake: Supabase's free plan pauses a project after a week without use.
  await (await getAccountsDb())
    .execute(
      sql`delete from requests r where (r.kind = 'review' and not exists (select 1 from reviews v where v.id::text = r.item))
        or (r.kind = 'reply' and not exists (select 1 from review_replies p where p.id::text = r.item))`,
    )
    .catch((e) => console.error("old flags", e));
  return Response.json({ ok: true });
}
