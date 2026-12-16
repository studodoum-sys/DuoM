"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { after } from "next/server";
import { getAccountsDb } from "@/db/client";
import { requests, reviewReplies, reviews } from "@/db/schema";
import { hit } from "@/lib/api-guard";
import { getSession } from "@/lib/auth";
import { getItem } from "@/lib/catalog";
import { fmt } from "@/lib/i18n/config";
import { actionT } from "@/lib/i18n/server";
import { mailConfigured, sendMail } from "@/lib/mail";
import { moderate } from "@/lib/moderation";
import { CONTACT_EMAIL, SITE } from "@/lib/site";
import { activeSuspension } from "@/lib/suspension";

export type ReviewState = { ok?: boolean; error?: string; values?: { rating: string; body: string } };

// refresh() and not revalidatePath: reviews are read on every request, so no cached page holds them. Rebuilding every
// page here left the prerendered ones with a slug (topics, guides, changelog entries) answering 500 until a restart.

// Signed in, email confirmed, not suspended, clean text, not too fast: what both reviews and replies need.
async function gate(t: Awaited<ReturnType<typeof actionT>>, body: string, key: string) {
  const session = await getSession();
  if (!session) return { error: t.reviews.signIn };
  if (!session.user.emailVerified) return { error: t.reviews.verifyFirst };
  const ban = await activeSuspension(session.user.id);
  if (ban) return { error: fmt(ban.until ? t.reviews.suspendedUntil : t.reviews.suspendedForever, { date: ban.until?.toISOString().slice(0, 10) ?? "", reason: ban.reason }) };
  const problem = moderate(body);
  if (problem) return { error: problem === "link" ? t.reviews.noLinks : t.reviews.badWords };
  if (!hit(`${key}:${session.user.id}`, key === "reply" ? 20 : 5, 60 * 60_000)) return { error: t.reviews.tooMany };
  return { session };
}

// Every check runs here, on the server: the form's own checks are only for speed.
export async function saveReview(_: ReviewState, f: FormData): Promise<ReviewState> {
  const t = await actionT();
  const item = String(f.get("item") ?? "").slice(0, 300);
  const rating = Number(f.get("rating"));
  const body = String(f.get("body") ?? "").trim().slice(0, 500);
  const values = { rating: String(f.get("rating") ?? ""), body };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: t.reviews.pickRating, values };
  const g = await gate(t, body, "review");
  if (!g.session) return { error: g.error, values };
  const session = g.session;
  if (!(await getItem(item))) return { error: t.reviews.noItem, values };
  const db = await getAccountsDb();
  await db
    .insert(reviews)
    .values({ item, userId: session.user.id, rating, body })
    .onConflictDoUpdate({ target: [reviews.item, reviews.userId], set: { rating, body, updatedAt: new Date() } });
  refresh();
  return { ok: true };
}

export async function deleteReview(f: FormData) {
  const session = await getSession();
  if (!session) return;
  const db = await getAccountsDb();
  // The user id in the where clause stops anyone deleting someone else's review.
  await db.delete(reviews).where(and(eq(reviews.id, Number(f.get("id"))), eq(reviews.userId, session.user.id)));
  refresh();
}

// Anyone signed in can flag a review; it goes to the admin inbox. At most 10 flags an hour per account.
export async function reportReview(f: FormData) {
  const session = await getSession();
  if (!session || !hit(`flag:${session.user.id}`, 10, 60 * 60_000)) return;
  const id = Number(f.get("id"));
  const db = await getAccountsDb();
  const [r] = await db.select({ id: reviews.id, item: reviews.item, body: reviews.body }).from(reviews).where(eq(reviews.id, id));
  if (!r) return;
  await db.insert(requests).values({ kind: "review", reason: "abuse", email: session.user.email, item: String(r.id), message: r.body || "(별점만)" });
  if (mailConfigured()) after(() => sendMail(CONTACT_EMAIL, `[DuoM] 후기 신고 #${r.id}`, [`항목: ${r.item}`, `후기: ${r.body}`, "", `${SITE}/admin`].join("\n")).catch(() => {}));
}

export type ReplyState = { ok?: boolean; error?: string; body?: string };

export async function saveReply(_: ReplyState, f: FormData): Promise<ReplyState> {
  const t = await actionT();
  const body = String(f.get("body") ?? "").trim().slice(0, 500);
  if (!body) return { error: t.reviews.emptyReply, body };
  const g = await gate(t, body, "reply");
  if (!g.session) return { error: g.error, body };
  const db = await getAccountsDb();
  const [r] = await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.id, Number(f.get("reviewId"))));
  if (!r) return { error: t.reviews.noItem, body };
  await db.insert(reviewReplies).values({ reviewId: r.id, userId: g.session.user.id, body });
  refresh();
  return { ok: true };
}

export async function deleteReply(f: FormData) {
  const session = await getSession();
  if (!session) return;
  const db = await getAccountsDb();
  await db.delete(reviewReplies).where(and(eq(reviewReplies.id, Number(f.get("id"))), eq(reviewReplies.userId, session.user.id)));
  refresh();
}

export async function reportReply(f: FormData) {
  const session = await getSession();
  if (!session || !hit(`flag:${session.user.id}`, 10, 60 * 60_000)) return;
  const db = await getAccountsDb();
  const [r] = await db.select({ id: reviewReplies.id, body: reviewReplies.body }).from(reviewReplies).where(eq(reviewReplies.id, Number(f.get("id"))));
  if (!r) return;
  await db.insert(requests).values({ kind: "reply", reason: "abuse", email: session.user.email, item: String(r.id), message: r.body });
  if (mailConfigured()) after(() => sendMail(CONTACT_EMAIL, `[DuoM] 답글 신고 #${r.id}`, [`답글: ${r.body}`, "", `${SITE}/admin`].join("\n")).catch(() => {}));
}
