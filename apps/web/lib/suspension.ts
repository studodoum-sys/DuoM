import { and, desc, eq, gt, isNull, or } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { suspensions } from "@/db/schema";

// The suspension in force for this account, if any: not lifted and not yet over (until null = permanent).
export async function activeSuspension(userId: string) {
  const db = await getAccountsDb();
  const [s] = await db
    .select({ reason: suspensions.reason, until: suspensions.until })
    .from(suspensions)
    .where(and(eq(suspensions.userId, userId), isNull(suspensions.liftedAt), or(isNull(suspensions.until), gt(suspensions.until, new Date()))))
    .orderBy(desc(suspensions.createdAt))
    .limit(1);
  return s ?? null;
}
