"use server";

import { getSession } from "@/lib/auth";
import { noticesOf, type Notice } from "@/lib/notices";
import { watchEnabled } from "./watch-actions";

export async function openNotices(): Promise<{ notices: Notice[]; watch: boolean }> {
  const session = await getSession();
  if (!session) return { notices: [], watch: false };
  const [notices, watch] = await Promise.all([noticesOf(session.user.id), watchEnabled()]);
  return { notices, watch };
}
