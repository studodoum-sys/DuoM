"use server";

import { and, asc, eq, inArray } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { watches } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { getItems } from "@/lib/catalog";
import { LOCALES } from "@/lib/i18n/config";
import { newerRelease } from "@/lib/latest";
import { installedPackage, watchKey } from "@/lib/watch";

const MAX = 50;
export async function watchEnabled() {
  return process.env.WATCH_ENABLED === "1";
}

// For the offer under a check result: whether to show it, and whether it still has to say that signing in is needed.
export async function watchOffer(): Promise<"off" | "signIn" | "ready"> {
  if (!(await watchEnabled())) return "off";
  return (await getSession()) ? "ready" : "signIn";
}

// The watchable ones among these names: listed MCP servers with an npm or PyPI package (a remote-only server has no
// version to fall behind), with the state they are in now, so the first email is about a change that comes later.
async function watchable(names: string[]) {
  const found = await getItems([...new Set(names)].slice(0, MAX));
  const out: { name: string; key: string }[] = [];
  for (const it of found.values()) {
    const pkg = it.type === "mcp" && it.status === "active" && it.listed ? installedPackage(it.serverJson) : null;
    if (!pkg) continue;
    const newest = await newerRelease(pkg.type, pkg.id, pkg.version);
    out.push({ name: it.name, key: watchKey(it.codeSignals, pkg.version, newest ?? pkg.version) });
  }
  return out;
}

export async function watchServers(names: string[], lang: string): Promise<{ added: number; n: number } | { error: "signIn" | "off" | "none" }> {
  if (!(await watchEnabled())) return { error: "off" };
  const session = await getSession();
  if (!session) return { error: "signIn" };
  const rows = await watchable(names.filter((n) => typeof n === "string"));
  if (!rows.length) return { error: "none" }; // a button must not say it watches when nothing was saved
  const l = (LOCALES as readonly string[]).includes(lang) ? lang : "en";
  const db = await getAccountsDb();
  const added = await db
    .insert(watches)
    .values(rows.map((r) => ({ userId: session.user.id, itemName: r.name, lang: l, sentKey: r.key })))
    .onConflictDoNothing()
    .returning({ n: watches.itemName });
  return { added: added.length, n: rows.length }; // n: also those watched before
}

export async function unwatch(name: string) {
  const session = await getSession();
  if (!session) return;
  const db = await getAccountsDb();
  await db.delete(watches).where(and(eq(watches.userId, session.user.id), eq(watches.itemName, name)));
}

export async function watchedNames(only?: string[]): Promise<string[]> {
  const session = await getSession();
  if (!session) return [];
  const db = await getAccountsDb();
  const rows = await db
    .select({ n: watches.itemName })
    .from(watches)
    .where(only ? and(eq(watches.userId, session.user.id), inArray(watches.itemName, only.length ? only : [""])) : eq(watches.userId, session.user.id))
    .orderBy(asc(watches.createdAt), asc(watches.itemName));
  return rows.map((r) => r.n);
}
