"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getAccountsDb, getDb } from "@/db/client";
import { and, inArray } from "drizzle-orm";
import { items, reviewReplies, reviews, suspensions, user } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { revalidateCatalog } from "@/lib/catalog";
import { isAdmin } from "@/lib/permissions";

// Hide an item now (from a report), or bring it back. Hidden items leave lists, pages and the API; sync keeps the flag.
export async function setHidden(f: FormData) {
  const session = await getSession();
  if (!isAdmin(session?.user)) throw new Error("forbidden");
  const name = String(f.get("name") ?? "");
  const hide = f.get("hide") === "1";
  const db = await getDb();
  await db.update(items).set({ hiddenAt: hide ? new Date() : null }).where(eq(items.name, name));
  revalidateCatalog();
  revalidatePath("/admin");
}

// Mark an account as a maker, or back to a plain user. Only plain users and makers change here: admin roles never do.
export async function setMaker(f: FormData) {
  const session = await getSession();
  if (!isAdmin(session?.user)) throw new Error("forbidden");
  const id = String(f.get("id") ?? "");
  const db = await getAccountsDb();
  await db
    .update(user)
    .set({ role: f.get("maker") === "1" ? "maker" : "user", updatedAt: new Date() })
    .where(and(eq(user.id, id), inArray(user.role, ["user", "maker"])));
  revalidatePath("/admin");
}

const adminOnly = async () => {
  const session = await getSession();
  if (!isAdmin(session?.user)) throw new Error("forbidden");
  return session!.user;
};
const refreshAdmin = () => revalidatePath("/[lang]/admin", "layout");

// Hide a review (with the reason the writer is told), or show it again.
export async function setReviewHidden(f: FormData) {
  await adminOnly();
  const hide = f.get("hide") === "1";
  const db = await getAccountsDb();
  await db
    .update(reviews)
    .set({ hiddenAt: hide ? new Date() : null, hiddenReason: hide ? String(f.get("reason") ?? "").slice(0, 300) || null : null })
    .where(eq(reviews.id, Number(f.get("id"))));
  refreshAdmin();
  revalidatePath("/[lang]", "layout");
}

// Suspend an account for 7 or 30 days or for good, with a reason the user sees. Admin accounts can't be suspended here.
export async function suspendUser(f: FormData) {
  const me = await adminOnly();
  const id = String(f.get("id") ?? "");
  const reason = String(f.get("reason") ?? "").trim().slice(0, 500);
  const days = { "7": 7, "30": 30, forever: null }[String(f.get("days"))];
  if (!reason || days === undefined || id === me.id) return;
  const db = await getAccountsDb();
  const [target] = await db.select({ role: user.role }).from(user).where(eq(user.id, id));
  if (!target || isAdmin(target)) return;
  await db.insert(suspensions).values({ userId: id, reason, until: days ? new Date(Date.now() + days * 86_400_000) : null, byUserId: me.id });
  refreshAdmin();
}

export async function liftSuspension(f: FormData) {
  await adminOnly();
  const db = await getAccountsDb();
  await db.update(suspensions).set({ liftedAt: new Date() }).where(eq(suspensions.id, Number(f.get("id"))));
  refreshAdmin();
}

export async function setReplyHidden(f: FormData) {
  await adminOnly();
  const hide = f.get("hide") === "1";
  const db = await getAccountsDb();
  await db
    .update(reviewReplies)
    .set({ hiddenAt: hide ? new Date() : null, hiddenReason: hide ? String(f.get("reason") ?? "").slice(0, 300) || null : null })
    .where(eq(reviewReplies.id, Number(f.get("id"))));
  refreshAdmin();
  revalidatePath("/[lang]", "layout");
}
