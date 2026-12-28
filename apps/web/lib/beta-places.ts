import { asc, eq } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { user } from "@/db/schema";
import { BETA_PLACES } from "./beta";

// Only confirmed addresses count, so made-up sign-ups take no place.
// shortcut: looked up on every view, and an old account confirmed late can push the last one out; write the date here once all places are taken.
export async function lastBeta() {
  const db = await getAccountsDb();
  const [last] = await db.select({ at: user.createdAt }).from(user).where(eq(user.emailVerified, true)).orderBy(asc(user.createdAt)).limit(1).offset(BETA_PLACES - 1);
  return last?.at;
}
