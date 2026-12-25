import { and, eq, inArray } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { user, watches } from "@/db/schema";
import { watchEnabled } from "@/app/watch-actions";
import { getItems } from "@/lib/catalog";
import { osvAliases } from "@/lib/code-scan";
import { reportError } from "@/lib/error-mail";
import { dateLong } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { hasLocale, localePath } from "@/lib/i18n/config";
import { authorized } from "@/lib/internal-auth";
import { newerRelease } from "@/lib/latest";
import { mailConfigured, sendMail, watchMailHtml, type WatchChange } from "@/lib/mail";
import { fixedIn } from "@/lib/maker";
import { SITE } from "@/lib/site";
import { changes, distinct, installedPackage, parts, watchKey, watchSubject } from "@/lib/watch";
import { stopToken } from "@/lib/watch-link";

export const maxDuration = 300;
const CAP = 85; // Resend's free plan sends 100 a day; maker-mail takes 5, sign-up codes need the rest

// Daily, after the scans (jobs.yml): one email per user whose watched servers got a new advisory or fell a major
// version behind since the last email, then those rows remember what was sent. Users with no change get nothing and
// their rows stay as they were.
// shortcut: every user in one call, fine for hundreds of watchers; page by user id when one call nears maxDuration.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!(await watchEnabled()) || !mailConfigured()) return Response.json({ sent: 0, remaining: 0, off: true });
  const db = await getAccountsDb();
  const rows = await db
    .select({ userId: watches.userId, name: watches.itemName, lang: watches.lang, sentKey: watches.sentKey, sentAt: watches.sentAt, email: user.email })
    .from(watches)
    .innerJoin(user, eq(user.id, watches.userId));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const byUser = Map.groupBy(rows, (r) => r.userId);
  const mailedToday = [...byUser.values()].filter((rs) => rs.some((r) => r.sentAt && r.sentAt >= today)).length;
  const items = await getItems([...new Set(rows.map((r) => r.name))]);

  let sent = 0;
  let capped = 0;
  for (const [userId, rs] of byUser) {
    if (rs.some((r) => r.sentAt && r.sentAt >= today)) continue;
    const changed: (WatchChange & { key: string })[] = [];
    for (const r of rs) {
      const it = items.get(r.name);
      const pkg = it?.type === "mcp" && it.status === "active" && it.listed ? installedPackage(it.serverJson) : null;
      if (!it || !pkg) continue; // hidden, delisted or no package any more: nothing to say
      const key = watchKey(it.codeSignals, pkg.version, await newerRelease(pkg.type, pkg.id, pkg.version), r.sentKey);
      const c = changes(r.sentKey, key);
      if (c.advisories.length) {
        const known = parts(r.sentKey).adv;
        c.advisories = distinct(c.advisories, known, await osvAliases([...c.advisories, ...known]));
      }
      if (!c.advisories.length && c.major === null) continue;
      const s = (it.codeSignals ?? []).find((s) => s.ruleId === "code.known-vuln")?.severity;
      const fixed = (it.codeSignals ?? []).map((s) => (s.ruleId === "code.newer-release" ? fixedIn(s.evidence) : null)).find((f) => f?.pkg === pkg.id)?.version ?? null;
      changed.push({ name: it.name, title: it.title ?? it.name, pkg: `${pkg.id} ${pkg.version}`, installed: pkg.version, level: s === "medium" || s === "low" ? s : "high", fixed, key, ...c });
    }
    if (!changed.length) continue;
    changed.sort((a, b) => Number(!a.advisories.length) - Number(!b.advisories.length)); // security problems first
    if (mailedToday + sent >= CAP) {
      capped++;
      continue;
    }
    const lang = hasLocale(rs[0].lang) ? rs[0].lang : "en";
    const w = getDict(lang).watch;
    const title = watchSubject(w.mail, changed);
    const stopUrl = `${SITE}${localePath("/watch/stop", lang)}?t=${encodeURIComponent(stopToken(userId))}`;
    const text = [title, "", ...changed.map((c) => `${c.title} (${c.pkg})\n${[c.advisories.length ? w.mail.advisory.replace("{ids}", c.advisories.join(", ")) : "", c.advisories.length && c.fixed ? w.mail.fix.replaceAll("{v}", c.fixed) : "", c.major !== null ? w.mail.major.replace("{major}", String(c.major)).replace("{installed}", c.installed) : ""].filter(Boolean).join("\n")}\n${SITE}${localePath(`/servers/${c.name}`, lang)}`), "", `${w.mail.stop}: ${stopUrl}`].join("\n");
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
  // remaining is always 0: a capped user waits for tomorrow, so the job's drain loop must not call again today.
  return Response.json({ sent, remaining: 0, capped });
}
