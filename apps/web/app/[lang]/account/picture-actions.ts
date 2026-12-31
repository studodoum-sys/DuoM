"use server";

import { refresh } from "next/cache";
import { getSession } from "@/lib/auth";
import { fmt } from "@/lib/i18n/config";
import { actionT } from "@/lib/i18n/server";
import { hit } from "@/lib/limit";
import { ICON_MAX } from "@/lib/maker";
import { setPicture } from "@/lib/picture";
import { picturesOpen } from "@/lib/picture-rules";
import { activeSuspension } from "@/lib/suspension";

// A picture is public like a review, so it takes the same: a confirmed address and no suspension.
export async function savePicture(form: FormData): Promise<{ error?: string }> {
  const t = await actionT();
  const session = await getSession();
  if (!session) return { error: t.icon.signInFirst };
  if (!picturesOpen()) return { error: t.settings.pictureSoon };
  if (!session.user.emailVerified) return { error: t.reviews.verifyFirst };
  const ban = await activeSuspension(session.user.id);
  if (ban) return { error: fmt(ban.until ? t.reviews.suspendedUntil : t.reviews.suspendedForever, { date: ban.until?.toISOString().slice(0, 10) ?? "", reason: ban.reason }) };
  if (!hit(`picture:${session.user.id}`, 10, 60 * 60_000)) return { error: t.settings.pictureTooMany };
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: t.icon.choose };
  if (file.size > ICON_MAX) return { error: t.icon.tooBig };
  try {
    await setPicture(session.user.id, new Uint8Array(await file.arrayBuffer()));
  } catch (e) {
    console.error("picture not saved", String(e));
    return { error: t.icon.badType };
  }
  refresh();
  return {};
}

export async function removePicture(): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session) return { error: (await actionT()).icon.signInFirst };
  await setPicture(session.user.id, null);
  refresh();
  return {};
}
