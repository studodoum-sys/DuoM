"use server";

import { eq } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { user } from "@/db/schema";
import { getSession } from "@/lib/auth";

// The first-visit tour was finished or closed: never shown to this account again, on any device.
export async function finishTour() {
  const session = await getSession();
  if (!session) return;
  const db = await getAccountsDb();
  await db.update(user).set({ onboardedAt: new Date() }).where(eq(user.id, session.user.id));
}
