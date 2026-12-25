"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { getDb } from "@/db/client";
import { revalidateCatalog } from "@/lib/catalog";
import { items } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { dropUploads } from "@/lib/file-store";
import { resolveIcon, storeIcon } from "@/lib/icons";
import { sniff } from "@/lib/image";
import { fmt, LOCALES } from "@/lib/i18n/config";
import { actionT } from "@/lib/i18n/server";
import { canEditServer } from "@/lib/permissions";
import { cleanNote, NOTE_MAX } from "@/lib/maker";

export type IconState = { error?: string; ok?: string };
const MAX = 1024 * 1024;

// The page exists once per language: refresh each.
const refresh = (name: string) => LOCALES.forEach((l) => revalidatePath(`/${l}/servers/${name}`));

async function editable(name: string) {
  const t = await actionT();
  const session = await getSession();
  if (!session) return { error: t.icon.signInFirst };
  if (!canEditServer(session.user, name)) return { error: t.icon.notAllowed };
  const db = await getDb();
  const [s] = await db.select().from(items).where(eq(items.name, name));
  return s ? { db, s } : { error: t.icon.notFound };
}

export async function uploadIcon(_: IconState, form: FormData): Promise<IconState> {
  const t = await actionT();
  const name = String(form.get("name") ?? "");
  const e = await editable(name);
  if ("error" in e) return { error: e.error };
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: t.icon.choose };
  if (file.size > MAX) return { error: t.icon.tooBig };
  const body = new Uint8Array(await file.arrayBuffer());
  // PNG, JPEG and WebP only: SVG can carry script and ICO is low quality.
  const type = sniff(body);
  if (type !== "png" && type !== "jpg" && type !== "webp") return { error: t.icon.badType };
  const stored = await storeIcon(body, type);
  await e.db.update(items).set({ icon: stored.path, iconHash: stored.hash, iconSource: "upload", iconCheckedAt: new Date() }).where(eq(items.name, name));
  after(() => dropUploads([e.s]));
  refresh(name);
  revalidateCatalog();
  return { ok: t.icon.updated };
}

export async function resetIcon(_: IconState, form: FormData): Promise<IconState> {
  const t = await actionT();
  const name = String(form.get("name") ?? "");
  const e = await editable(name);
  if ("error" in e) return { error: e.error };
  const found = e.s.serverJson && (await resolveIcon(e.s.serverJson, e.s.websiteUrl, new Set()).catch(() => null));
  await e.db
    .update(items)
    .set({ icon: found?.path ?? null, iconHash: found?.hash ?? null, iconSource: found?.source ?? null, iconCheckedAt: new Date() })
    .where(eq(items.name, name));
  after(() => dropUploads([e.s]));
  refresh(name);
  revalidateCatalog();
  return { ok: found ? t.icon.backToAuto : t.icon.noAuto };
}

// The maker's answer to the risk signals (lib/maker.ts). The same people who may change the icon: the maker, or an admin
// clearing an answer that should not be there.
export async function saveNote(_: IconState, form: FormData): Promise<IconState> {
  const t = await actionT();
  const name = String(form.get("name") ?? "");
  const e = await editable(name);
  if ("error" in e) return { error: e.error };
  const note = cleanNote(form.get("note"));
  if (note === undefined) return { error: fmt(t.maker.tooLong, { n: NOTE_MAX }) };
  await e.db.update(items).set({ makerNote: note }).where(eq(items.name, name));
  refresh(name);
  return { ok: t.maker.saved };
}
