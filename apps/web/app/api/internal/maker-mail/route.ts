import { and, eq, isNotNull, sql } from "drizzle-orm";
import { getAccountsDb, getDb } from "@/db/client";
import { items, user } from "@/db/schema";
import { getItems } from "@/lib/catalog";
import { liveCodeSignals, osvAliases, osvLevels } from "@/lib/code-scan";
import { reportError } from "@/lib/error-mail";
import { authorized } from "@/lib/internal-auth";
import { mailConfigured, type MakerFix, makerMail, sendMail } from "@/lib/mail";
import { lateFixes, makerPrefix, noted, raised, untold } from "@/lib/maker";
import { SITE } from "@/lib/site";
import { stopToken } from "@/lib/watch-link";

export const maxDuration = 300;
const START = Date.parse("2027-01-03T00:00:00+09:00"); // the privacy policy announces these emails for this day
const LEVELS_FROM = Date.parse("2027-01-06T00:00:00+09:00"); // and for this one, that they keep how bad each vulnerability was rated
const CAP = 5; // a run; see CAP in watch-mail

// Daily, after the scans (jobs.yml): tells the maker of a server (lib/maker.ts) that the registry lists a version with known
// vulnerabilities although a fixed one is out: once per version, and again for each new vulnerability in it or one now rated high. The page counts it
// 30 days after the fix.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (Date.now() < START || !mailConfigured()) return Response.json({ sent: 0, off: true });
  const claimed = await (await getDb()).select({ name: items.name }).from(items)
    .where(and(eq(items.type, "mcp"), eq(items.status, "active"), items.listed, isNotNull(items.makerVerifiedAt), sql`${items.codeSignals} @> '[{"ruleId":"code.newer-release"}]'`));
  const servers = [...(await getItems(claimed.map((r) => r.name))).values()];
  const db = await getAccountsDb();
  const makers = servers.length ? await db.select({ id: user.id, email: user.email, login: user.githubLogin, told: user.fixMailed }).from(user)
    .where(and(isNotNull(user.githubLogin), eq(user.emailVerified, true), eq(user.fixMailOff, false))) : [];

  let sent = 0;
  let waiting = 0;
  for (const m of makers) {
    const prefix = makerPrefix(m.login);
    const late = servers
      .filter((s) => prefix && s.name.toLowerCase().startsWith(prefix))
      .flatMap((s) => lateFixes(liveCodeSignals(s)).map((f) => ({ ...f, name: s.name, title: s.title ?? s.name })));
    const ids = Date.now() < LEVELS_FROM ? [] : [...new Set(late.flatMap((f) => f.ids))];
    const levels = await osvLevels(ids.map((id) => [id]));
    const rated = new Map(ids.map((id, i) => [id, levels[i]]));
    const fixes: MakerFix[] = [];
    for (const f of late) {
      const fresh = await untold(f, m.told, osvAliases);
      const up = raised(f, m.told, rated);
      if (fresh || up.length) fixes.push({ ...f, fresh: fresh ?? [], raised: up });
    }
    const save = (told: string[]) => db.update(user).set({ fixMailed: told }).where(eq(user.id, m.id));
    if (!fixes.length) {
      const told = late.reduce((t, f) => noted(f, t, [], rated), m.told);
      if (told.join() !== m.told.join()) await save(told);
      continue;
    }
    if (sent >= CAP) {
      waiting++;
      continue;
    }
    const mail = makerMail(fixes, `${SITE}/watch/stop?for=maker&t=${encodeURIComponent(stopToken(m.id, "maker"))}`);
    try {
      await sendMail(m.email, mail.subject, mail.text, mail.html);
    } catch (e) {
      await reportError(e, { routePath: "/api/internal/maker-mail", routeType: "route" });
      continue; // not marked: tomorrow's run tries again
    }
    sent++;
    await save(fixes.reduce((t, f) => noted(f, t, f.ids, rated), m.told));
  }
  return Response.json({ sent, waiting });
}
