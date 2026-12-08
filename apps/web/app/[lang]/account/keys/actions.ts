"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getAccountsDb } from "@/db/client";
import { apiKeys } from "@/db/schema";
import { createKey } from "@/lib/api-keys";
import { getSession } from "@/lib/auth";
import { mailConfigured } from "@/lib/mail";
import { fmt } from "@/lib/i18n/config";
import { actionT } from "@/lib/i18n/server";

// The keys page exists once per language.
const refresh = () => revalidatePath("/[lang]/account/keys", "page");

export type CreateState = { key?: string; error?: string };

// Every action re-checks the session: hiding a button is not access control (plan §6).
export async function createKeyAction(_: CreateState, form: FormData): Promise<CreateState> {
  const t = await actionT();
  const session = await getSession();
  if (!session) return { error: t.keys.signInFirst };
  if (!session.user.emailVerified) return { error: mailConfigured() ? t.keys.verifyFirst : t.keys.verifyUnavailable };
  // No name given: one is made from the date, so the button never has to be disabled.
  const name = String(form.get("name") ?? "").trim().slice(0, 60) || fmt(t.keys.autoName, { date: new Date().toISOString().slice(0, 10) });
  const days = { "30": 30, "90": 90, never: null }[String(form.get("expires"))];
  if (days === undefined) return { error: t.keys.pickExpiry };
  const db = await getAccountsDb();
  const active = await db.$count(apiKeys, and(eq(apiKeys.userId, session.user.id), isNull(apiKeys.revokedAt)));
  if (active >= 20) return { error: t.keys.tooMany };
  const key = await createKey(session.user.id, name, days);
  refresh();
  return { key };
}

export async function revokeKeyAction(form: FormData) {
  const session = await getSession();
  if (!session) return;
  const id = Number(form.get("id"));
  const db = await getAccountsDb();
  // The user id in the where clause stops anyone revoking someone else's key.
  await db.update(apiKeys).set({ revokedAt: new Date() }).where(and(eq(apiKeys.id, id), eq(apiKeys.userId, session.user.id)));
  refresh();
}
