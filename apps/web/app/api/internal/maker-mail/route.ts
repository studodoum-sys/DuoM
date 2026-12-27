import { and, eq, isNotNull, sql } from "drizzle-orm";
import { getAccountsDb, getDb } from "@/db/client";
import { items, user } from "@/db/schema";
import { getItems } from "@/lib/catalog";
import { liveCodeSignals, osvAliases } from "@/lib/code-scan";
import { reportError } from "@/lib/error-mail";
import { authorized } from "@/lib/internal-auth";
import { mailConfigured, type MakerFix, makerMail, sendMail } from "@/lib/mail";
import { lateFixes, makerPrefix, toldEntry, untold } from "@/lib/maker";
import { SITE } from "@/lib/site";
import { stopToken } from "@/lib/watch-link";

export const maxDuration = 300;
const START = Date.parse("2027-01-03T00:00:00+09:00"); // the privacy policy announces these emails for this day
const CAP = 5; // a run; see CAP in watch-mail

// Daily, after the scans (jobs.yml): tells the maker of a server (lib/maker.ts) that the registry lists a version with known
// vulnerabilities although a fixed one is out: once per version, and again for each new vulnerability in it. The page counts it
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
    const fixes: MakerFix[] = [];
    for (const f of late) {
      const fresh = await untold(f, m.told, osvAliases);
      if (fresh) fixes.push({ ...f, fresh });
    }
    if (!fixes.length) continue;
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
    await db.update(user).set({ fixMailed: [...new Set([...m.told, ...fixes.flatMap((f) => f.ids.map((id) => toldEntry(f, id)))])] }).where(eq(user.id, m.id));
  }
  return Response.json({ sent, waiting });
}
