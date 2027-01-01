"use server";

import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { watches } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { getItems } from "@/lib/catalog";
import { ECO, osvBatch } from "@/lib/code-scan";
import { LOCALES } from "@/lib/i18n/config";
import { releaseVersion } from "@/lib/latest";
import { advisoryIds, installedPackage, parsePick, pinnedVersion, watchKey } from "@/lib/watch";

const MAX = 50;
export async function watchEnabled() {
  return process.env.WATCH_ENABLED === "1";
}

// For the offer under a check result: whether to show it, and whether it still has to say that signing in is needed.
export async function watchOffer(): Promise<"off" | "signIn" | "ready"> {
  if (!(await watchEnabled())) return "off";
  return (await getSession()) ? "ready" : "signIn";
}

// The watchable ones among these picks (parsePick): listed MCP servers with an npm or PyPI package (a remote-only server
// has no version to fall behind), with the state they are in now, so the first email is about a change that comes later.
async function watchable(texts: string[]) {
  const picks = new Map(texts.flatMap((x) => parsePick(x) ?? []).map((p) => [p.name, p.pin]));
  const found = await getItems([...picks.keys()].slice(0, MAX));
  const rows = [...found.values()].flatMap((it) => {
    const pkg = it.type === "mcp" && it.status === "active" && it.listed ? installedPackage(it.serverJson) : null;
    const pin = picks.get(it.name);
    return pkg ? [{ it, pkg, own: pinnedVersion(pin, pkg), pinSaid: pin !== undefined }] : [];
  });
  const [newest, ids] = await Promise.all([
    Promise.all(rows.map((r) => releaseVersion(r.pkg.type, r.pkg.id))),
    osvBatch(rows.map((r) => ({ package: { name: r.pkg.id, ecosystem: ECO[r.pkg.type] }, version: r.own ?? r.pkg.version }))),
  ]);
  return rows.map(({ it, pkg, own, pinSaid }, i) => ({ itemName: it.name, version: own, sentKey: watchKey(own ? ids[i] : advisoryIds(it.codeSignals), own ?? pkg.version, newest[i]), pinSaid }));
}

// fromLink: nobody pressed the button here, an address named the servers. It may add a watch, not change the version of one.
export async function watchServers(names: string[], lang: string, fromLink = false): Promise<{ added: number; n: number } | { error: "signIn" | "off" | "none" }> {
  if (!(await watchEnabled())) return { error: "off" };
  const session = await getSession();
  if (!session) return { error: "signIn" };
  const rows = await watchable(names.filter((n) => typeof n === "string"));
  if (!rows.length) return { error: "none" }; // a button must not say it watches when nothing was saved
  const l = (LOCALES as readonly string[]).includes(lang) ? lang : "en";
  const db = await getAccountsDb();
  const put = (replaces: boolean) => rows.filter((r) => (r.pinSaid && !fromLink) === replaces).map(({ itemName, version, sentKey }) => ({ userId: session.user.id, lang: l, itemName, version, sentKey }));
  const [named, configured] = [put(false), put(true)];
  if (named.length) await db.insert(watches).values(named).onConflictDoNothing();
  // Watched before, now with another version in the config: what is known starts again from that version.
  if (configured.length)
    await db
      .insert(watches)
      .values(configured)
      .onConflictDoUpdate({ target: [watches.userId, watches.itemName], set: { version: sql`excluded.version`, sentKey: sql`excluded.sent_key`, sentAt: null, createdAt: sql`excluded.created_at` }, setWhere: sql`${watches.version} is distinct from excluded.version` });
  return { added: rows.length, n: rows.length };
}

export async function unwatch(name: string) {
  const session = await getSession();
  if (!session) return;
  const db = await getAccountsDb();
  await db.delete(watches).where(and(eq(watches.userId, session.user.id), eq(watches.itemName, name)));
}

export async function watchedServers(only?: string[]): Promise<{ name: string; version: string | null; sentKey: string }[]> {
  const session = await getSession();
  if (!session) return [];
  const db = await getAccountsDb();
  return db
    .select({ name: watches.itemName, version: watches.version, sentKey: watches.sentKey })
    .from(watches)
    .where(only ? and(eq(watches.userId, session.user.id), inArray(watches.itemName, only.length ? only : [""])) : eq(watches.userId, session.user.id))
    .orderBy(asc(watches.createdAt), asc(watches.itemName));
}
