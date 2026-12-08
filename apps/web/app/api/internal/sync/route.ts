import { sql } from "drizzle-orm";
import { flush, getAccountsDb, getDb } from "@/db/client";
import { revalidateCatalog } from "@/lib/catalog";
import { authorized } from "@/lib/internal-auth";
import { syncRegistry } from "@/lib/sync";

// Vercel: the longest a function may run on the free plan (with fluid compute).
export const maxDuration = 300;

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    const result = await syncRegistry(await getDb(), new URL(req.url).searchParams.has("full"));
    revalidateCatalog();
    await flush();
    // The daily job also touches the accounts database: Supabase's free plan pauses a project after a week without use.
    await (await getAccountsDb()).execute(sql`select 1`).catch(() => {});
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
