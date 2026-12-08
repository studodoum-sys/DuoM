"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import { getAccountsDb } from "@/db/client";
import { requests } from "@/db/schema";
import { hit } from "@/lib/api-guard";
import { getItem } from "@/lib/catalog";
import { actionT } from "@/lib/i18n/server";
import { mailConfigured, sendMail } from "@/lib/mail";
import { REPORT_REASONS, ticket } from "@/lib/requests";
import { CONTACT_EMAIL, SITE } from "@/lib/site";

// The operator hears about every new sign-up and report by email (after the reply, so a mail error never fails the form).
const notify = (subject: string, lines: string[]) => {
  if (mailConfigured()) after(() => sendMail(CONTACT_EMAIL, subject, [...lines, "", `${SITE}/admin`].join("\n")).catch(() => {}));
};

type Field = "email" | "item" | "reason" | "message";
export type RequestState = { ok?: boolean; ticket?: string; updated?: boolean; error?: string; errors?: Partial<Record<Field, string>>; values?: Record<string, string> };

// Maker waitlist and report forms. Input is from anyone: checked, capped, a hidden honeypot field,
// and at most 3 sends per IP address every 10 minutes (in process memory).
export async function sendRequest(_: RequestState, f: FormData): Promise<RequestState> {
  const t = await actionT();
  const get = (k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
  const kind = f.get("kind") === "report" ? "report" : "waitlist";
  const email = get("email", 200);
  const message = get("message", 4000);
  const item = get("item", 300);
  const reason = get("reason", 40);
  const values = { email, message, item, reason };
  // Bots fill every field; people never see this one. Answer as if it worked so the bot learns nothing.
  if (get("website", 200)) return { ok: true, ticket: kind === "report" ? ticket(100_000 + Math.floor(Math.random() * 900_000)) : undefined };

  const errors: RequestState["errors"] = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = t.request.badEmail;
  if (kind === "report") {
    if (!(REPORT_REASONS as readonly string[]).includes(reason)) errors.reason = t.request.pickReason;
    if (message.length < 10) errors.message = t.request.tooShort;
    if (item && !(await getItem(item))) errors.item = t.request.noSuchItem;
  }
  if (Object.keys(errors).length) return { errors, values };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!hit(`req:${ip}`, 3, 10 * 60_000)) return { error: t.request.tooMany, values };

  const db = await getAccountsDb();
  if (kind === "waitlist") {
    // One entry per email: signing up again updates the note instead of adding a second row.
    const [had] = await db.select({ id: requests.id }).from(requests).where(and(eq(requests.kind, "waitlist"), eq(requests.email, email)));
    if (had) {
      if (message) await db.update(requests).set({ message }).where(eq(requests.id, had.id));
      return { ok: true, updated: true };
    }
    await db.insert(requests).values({ kind, email, message });
    notify(`[DuoM] 제작자 대기 명단: ${email}`, [`이메일: ${email}`, `만드는 것: ${message || "(비어 있음)"}`]);
    return { ok: true };
  }
  const [row] = await db.insert(requests).values({ kind, reason, email, item: item || null, message }).returning({ id: requests.id });
  notify(`[DuoM] 신고 ${ticket(row.id)}: ${reason}`, [`이메일: ${email}`, `항목: ${item || "(없음)"}`, `사유: ${reason}`, "", message]);
  return { ok: true, ticket: ticket(row.id) };
}
