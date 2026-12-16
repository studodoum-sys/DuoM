import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { mcpCalls } from "@/db/schema";
import { hit } from "./api-guard";
import { describeError, type ErrorContext } from "./error-report";
import { mailConfigured, sendMail } from "./mail";
import { CONTACT_EMAIL } from "./site";

const MAX_A_DAY = 20; // different errors; the mailbox also sends sign-up codes and has a daily limit

// How many times this was counted today, all servers together (the daily counters table, lib/count.ts).
async function today(tool: string) {
  const db = await getDb();
  const [row] = await db
    .insert(mcpCalls)
    .values({ day: new Date().toISOString().slice(0, 10), tool, calls: 1 })
    .onConflictDoUpdate({ target: [mcpCalls.day, mcpCalls.tool], set: { calls: sql`${mcpCalls.calls} + 1` } })
    .returning({ calls: mcpCalls.calls });
  return row.calls;
}

// Mails the operator the first time an error shows up in a day. Never throws: it runs while a request is failing.
export async function reportError(error: unknown, ctx: ErrorContext) {
  try {
    if (!mailConfigured()) return;
    const e = describeError(error, ctx, process.env.K_SERVICE ? "Cloud Run" : process.env.VERCEL ? "Vercel" : "local");
    // Memory first, so a page failing on every visit does not also write to the database every time.
    if (!e || !hit(`error:${e.key}`, 1, 86_400_000)) return;
    try {
      if ((await today(`error:${e.key}`)) > 1 || (await today("error-mails")) > MAX_A_DAY) return;
    } catch {
      // The database itself may be what is down: then memory alone decides.
      if (!hit("error-mails", MAX_A_DAY, 86_400_000)) return;
    }
    await sendMail(CONTACT_EMAIL, e.subject, e.text);
  } catch (err) {
    console.error("error mail failed", err);
  }
}
