import { and, eq, inArray } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { user, watches } from "@/db/schema";
import { watchEnabled } from "@/app/watch-actions";
import { getItems } from "@/lib/catalog";
import { news } from "@/lib/changes";
import { ECO, newer, osvAliases, osvBatch, osvLevels } from "@/lib/code-scan";
import { compare, type Compared } from "@/lib/compare";
import { reportError } from "@/lib/error-mail";
import { dateLong } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { hasLocale, type Locale, localePath } from "@/lib/i18n/config";
import { authorized } from "@/lib/internal-auth";
import { releaseVersion } from "@/lib/latest";
import { mailConfigured, quietMail, sendMail, watchMailHtml, watchMailText, type WatchChange } from "@/lib/mail";
import { SITE } from "@/lib/site";
import { compareHref } from "@/lib/versions";
import { advisoryIds, changes, distinct, installedPackage, keyOf, parts, quietDue, watchKey, watchSubject } from "@/lib/watch";
import { stopToken } from "@/lib/watch-link";

export const maxDuration = 300;
const CAP = 85; // Resend's free plan sends 100 a day; maker-mail takes 5, sign-up codes need the rest
// Releases nobody has read yet are read here, one after the other; what does not fit tonight is compared tomorrow.
const READS = 30;
const READ_MS = 200_000;

// Daily, after the scans (jobs.yml): one email per user whose watched servers got a new advisory, fell a major version
// behind or start doing something new since the last email, then those rows remember what was sent. Users with no change
// get nothing and their rows stay as they were (a release with nothing new too, so small steps add up to one), unless
// they heard nothing for 30 days: then one email says so (quietDue).
// shortcut: every user in one call, fine for hundreds of watchers; page by user id when one call nears maxDuration.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!(await watchEnabled()) || !mailConfigured()) return Response.json({ sent: 0, remaining: 0, off: true });
  const db = await getAccountsDb();
  const rows = await db
    .select({ userId: watches.userId, name: watches.itemName, version: watches.version, lang: watches.lang, sentKey: watches.sentKey, sentAt: watches.sentAt, createdAt: watches.createdAt, email: user.email, quietAt: user.quietMailedAt, quietOff: user.quietMailOff })
    .from(watches)
    .innerJoin(user, and(eq(user.id, watches.userId), eq(user.emailVerified, true)));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const items = await getItems([...new Set(rows.map((r) => r.name))]);
  // Hidden, delisted or no package any more: nothing to say.
  const watched = rows.flatMap((r) => {
    const it = items.get(r.name);
    const pkg = it?.type === "mcp" && it.status === "active" && it.listed ? installedPackage(it.serverJson) : null;
    return it && pkg ? [{ ...r, it, pkg, installed: r.version ?? pkg.version }] : [];
  });
  type Watched = (typeof watched)[number];

  // A version from the user's own config: the item's signals are about the registry's, so OSV is asked about this one.
  const own = watched.filter((w) => w.version);
  const found = await osvBatch(own.map((w) => ({ package: { name: w.pkg.id, ecosystem: ECO[w.pkg.type] }, version: w.installed })));
  const ownIds = new Map(own.map((w, i) => [w, found[i]]));

  const packages = [...new Map(watched.map((w) => [`${w.pkg.type}:${w.pkg.id}`, w.pkg])).entries()];
  const newest = new Map<string, string | null>();
  for (let i = 0; i < packages.length; i += 10) await Promise.all(packages.slice(i, i + 10).map(async ([key, p]) => newest.set(key, await releaseVersion(p.type, p.id))));

  // What the newest release does that the one the user knows did not. null: nothing to compare, or not read tonight.
  const until = Date.now() + READ_MS;
  let reads = 0;
  const compared = new Map<string, Promise<Compared | "large" | "busy">>();
  async function newsOf(w: Watched, lang: Locale): Promise<WatchChange["news"]> {
    const [seen, to] = [parts(w.sentKey).seen, newest.get(`${w.pkg.type}:${w.pkg.id}`)];
    if (!seen || !to || !newer(to, seen)) return null;
    const key = `${w.pkg.type}:${w.pkg.id} ${seen} ${to}`;
    const got = compared.get(key) ?? compare(w.pkg.type, w.pkg.id, seen, to, () => Date.now() < until && reads++ < READS);
    compared.set(key, got);
    const c = await got;
    const lines = typeof c === "string" ? [] : news(c.changes, c.a, getDict(lang));
    return lines.length ? { to, lines, compare: compareHref(w.pkg, { from: w.version && newer(to, w.version) ? w.version : seen, to }) } : null;
  }

  const byUser = Map.groupBy(watched, (r) => r.userId);
  const allRows = Map.groupBy(rows, (r) => r.userId);
  const quiet: Watched[][] = [];
  const mailedToday = new Set(rows.flatMap((r) => [r.sentAt, r.quietAt].some((at) => at && at >= today) ? [r.userId] : []));
  let sent = 0;
  let capped = 0;
  for (const [userId, rs] of byUser) {
    if (mailedToday.has(userId)) continue;
    const lang = hasLocale(rs[0].lang) ? rs[0].lang : "en";
    const changed: (WatchChange & { key: string })[] = [];
    for (const r of rs) {
      const { it, pkg, installed } = r;
      const was = parts(r.sentKey);
      const now = newest.get(`${pkg.type}:${pkg.id}`) ?? null;
      const key = watchKey(r.version ? (ownIds.get(r) ?? null) : advisoryIds(it.codeSignals), installed, now, r.sentKey);
      const c = changes(r.sentKey, key);
      if (c.advisories.length) c.advisories = distinct(c.advisories, was.adv, await osvAliases([...c.advisories, ...was.adv]));
      const added = await newsOf(r, lang);
      if (!c.advisories.length && c.major === null && !added) {
        // Watched before releases were compared, or the lookup failed then: from today's release on.
        if (!was.seen && now) await db.update(watches).set({ sentKey: keyOf({ ...was, seen: now }) }).where(and(eq(watches.userId, userId), eq(watches.itemName, r.name)));
        continue;
      }
      const s = r.version ? (await osvLevels([c.advisories]))[0] : it.codeSignals?.find((s) => s.ruleId === "code.known-vuln")?.severity;
      const clean = c.advisories.length && now && newer(now, installed) ? (await osvBatch([{ package: { name: pkg.id, ecosystem: ECO[pkg.type] }, version: now }]))[0]?.length === 0 : false;
      changed.push({
        name: it.name, title: it.title ?? it.name, pkg: `${pkg.id} ${installed}`, installed, own: !!r.version, level: s === "medium" || s === "low" ? s : "high", fixed: clean ? now : null, ...c, news: added,
        key: added ? keyOf({ ...parts(key), seen: added.to, told: !c.advisories.length && c.major === null ? added.to : "" }) : key,
      });
    }
    if (!changed.length) {
      if (!rs[0].quietOff && quietDue(allRows.get(userId) ?? rs, rs[0].quietAt)) quiet.push(rs);
      continue;
    }
    if (mailedToday.size + sent >= CAP) {
      capped++;
      continue;
    }
    changed.sort((a, b) => Number(b.advisories.length > 0) - Number(a.advisories.length > 0)); // advisories first
    const w = getDict(lang).watch;
    const title = watchSubject(w.mail, changed);
    const stopUrl = `${SITE}${localePath("/watch/stop", lang)}?t=${encodeURIComponent(stopToken(userId))}`;
    const text = watchMailText({ title, t: w.mail, lang, changes: changed, stopUrl });
    try {
      await sendMail(rs[0].email, title, text, watchMailHtml({ title, t: w.mail, levels: getDict(lang).signals.severity, date: dateLong(new Date(), lang), lang, changes: changed, stopUrl }));
    } catch (e) {
      await reportError(e, { routePath: "/api/internal/watch-mail", routeType: "route" });
      continue; // not marked: tomorrow's run tries again
    }
    sent++;
    const now = new Date();
    for (const c of changed) await db.update(watches).set({ sentKey: c.key, sentAt: now }).where(and(eq(watches.userId, userId), inArray(watches.itemName, [c.name])));
  }

  // After the alerts, with what they left of today's emails.
  const asked = quiet.flat();
  const known = new Map((await osvBatch(asked.map((w) => ({ package: { name: w.pkg.id, ecosystem: ECO[w.pkg.type] }, version: w.installed })))).map((ids, i) => [asked[i], ids]));
  let quietSent = 0;
  for (const rs of quiet) {
    if (mailedToday.size + sent + quietSent >= CAP) break;
    const servers = [];
    for (const r of rs) {
      const ids = known.get(r);
      if (!ids) break; // OSV did not answer: nothing can be said tonight
      const [now, level] = [newest.get(`${r.pkg.type}:${r.pkg.id}`) ?? null, ids.length ? (await osvLevels([ids]))[0] : null];
      servers.push({
        name: r.it.name, title: r.it.title ?? r.it.name, pkg: `${r.pkg.id} ${r.installed}`, own: !!r.version, newer: now && newer(now, r.installed) ? now : null,
        advisories: ids.length ? distinct(ids, [], await osvAliases(ids)) : [], level: level === "medium" || level === "low" ? level : ("high" as const),
      });
    }
    if (servers.length < rs.length) continue;
    const lang = hasLocale(rs[0].lang) ? rs[0].lang : "en";
    const mail = quietMail({ t: getDict(lang).watch.mail, levels: getDict(lang).signals.severity, lang, servers, stopUrl: `${SITE}${localePath("/watch/stop", lang)}?for=quiet&t=${encodeURIComponent(stopToken(rs[0].userId, "quiet"))}` });
    try {
      await sendMail(rs[0].email, mail.subject, mail.text, mail.html);
    } catch (e) {
      await reportError(e, { routePath: "/api/internal/watch-mail", routeType: "route" });
      continue; // not marked: tomorrow's run tries again
    }
    quietSent++;
    await db.update(user).set({ quietMailedAt: new Date() }).where(eq(user.id, rs[0].userId));
  }
  // remaining is always 0: a capped user waits for tomorrow, so the job's drain loop must not call again today.
  return Response.json({ sent, quiet: quietSent, remaining: 0, capped });
}
