import { sql } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { revalidateCatalog } from "@/lib/catalog";
import { authorized } from "@/lib/internal-auth";

// Called after jobs that ran outside Vercel (scripts/job.ts in GitHub Actions): only the site's own cache can be cleared
// from here. Cheap on purpose: the heavy work used none of Vercel's function CPU.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  revalidateCatalog();
  const db = await getAccountsDb();
  // Sign-ins that ran out: the library deletes one only when that same browser comes back, and each holds an IP address.
  // Used-up codes hold an email address. Also keeps the database awake: Supabase's free plan pauses it after a week without use.
  await db.execute(sql`delete from session where expires_at < now()`).catch((e) => console.error("old sign-ins", e));
  await db.execute(sql`delete from verification where expires_at < now()`).catch((e) => console.error("old codes", e));
  // Flags of a review or reply that is gone: nobody sees them any more, and they hold the address of whoever flagged it.
  await db
    .execute(
      sql`delete from requests r where (r.kind = 'review' and not exists (select 1 from reviews v where v.id::text = r.item))
        or (r.kind = 'reply' and not exists (select 1 from review_replies p where p.id::text = r.item))`,
    )
    .catch((e) => console.error("old flags", e));
  return Response.json({ ok: true });
}
