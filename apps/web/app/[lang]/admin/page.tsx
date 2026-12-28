import { and, desc, eq, gte, inArray, isNotNull, ne, or, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAccountsDb, getDb } from "@/db/client";
import type { Dict } from "@/lib/i18n";
import { CHECK_FROM } from "@/lib/count";
import { items, mcpCalls, requests, reviewReplies, reviews, user } from "@/db/schema";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { ServerIcon } from "@/app/server-card";
import { ago } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { makerLogin, makerPrefix } from "@/lib/maker";
import { isAdmin } from "@/lib/permissions";
import { ticket, type ReportReason } from "@/lib/requests";
import { setHidden, setMaker } from "./actions";
import { DoneForm } from "./done-form";
import { ReviewHideForm } from "./review-hide-form";

export async function generateMetadata() {
  return { title: (await getT()).meta.admin };
}

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <Inbox />
    </Suspense>
  );
}

// Reports and maker waitlist sign-ups. Not an admin: a 404, so the page doesn't reveal it exists.
async function Inbox() {
  const [session, t, lang] = await Promise.all([getSession(), getT(), getLang()]);
  if (!isAdmin(session?.user)) notFound();
  const [db, catalog] = await Promise.all([getAccountsDb(), getDb()]);
  // shortcut: newest 300, no paging; a handled one is deleted (closeRequests).
  const rows = await db.select().from(requests).orderBy(desc(requests.createdAt)).limit(300);
  const reports = rows.filter((r) => r.kind === "report");
  const waitlist = rows.filter((r) => r.kind === "waitlist");
  const flags = rows.filter((r) => r.kind === "review");
  const flagged = flags.length
    ? await db
        .select({ id: reviews.id, item: reviews.item, body: reviews.body, rating: reviews.rating, hiddenAt: reviews.hiddenAt, userId: reviews.userId, email: user.email })
        .from(reviews)
        .innerJoin(user, eq(user.id, reviews.userId))
        .where(inArray(reviews.id, [...new Set(flags.map((r) => Number(r.item)))]))
    : [];
  const replyFlags = rows.filter((r) => r.kind === "reply");
  const flaggedReplies = replyFlags.length
    ? await db
        .select({ id: reviewReplies.id, body: reviewReplies.body, hiddenAt: reviewReplies.hiddenAt, userId: reviewReplies.userId, email: user.email })
        .from(reviewReplies)
        .innerJoin(user, eq(user.id, reviewReplies.userId))
        .where(inArray(reviewReplies.id, [...new Set(replyFlags.map((r) => Number(r.item)))]))
    : [];
  const names = [...new Set(reports.map((r) => r.item).filter((x): x is string => !!x))];
  // shortcut: newest 300 accounts, no search; add search when there are more.
  const accounts = await db
    .select({ id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt, githubLogin: user.githubLogin })
    .from(user)
    .orderBy(desc(user.createdAt))
    .limit(300);
  const byEmail = new Map(accounts.map((a) => [a.email.toLowerCase(), a]));
  const byLogin = new Map(accounts.flatMap((a) => (a.githubLogin ? [[a.githubLogin.toLowerCase(), a] as const] : [])));
  const state = new Map(
    names.length ? (await catalog.select({ name: items.name, hiddenAt: items.hiddenAt }).from(items).where(inArray(items.name, names))).map((x) => [x.name, x.hiddenAt]) : [],
  );
  const cols = { name: items.name, description: items.description, hiddenAt: items.hiddenAt, title: items.title, icon: items.icon, status: items.status };
  const added = await catalog
    .select({ ...cols, at: items.firstSeenAt })
    .from(items)
    .where(sql`${items.source} = 'user'`) // a literal, so the partial index items_user_added applies
    .orderBy(sql`${items.status} = 'pending' desc`, desc(items.firstSeenAt)) // waiting for approval first
    .limit(100);
  // Servers that were in the registry before their maker signed in with GitHub, by the index items_name_lower_prefix.
  const prefixes = accounts.flatMap((a) => makerPrefix(a.githubLogin) ?? []);
  const linked = prefixes.length
    ? await catalog
        .select({ ...cols, at: sql<Date>`${items.makerVerifiedAt}`.mapWith(items.makerVerifiedAt) })
        .from(items)
        .where(and(or(...prefixes.map((p) => sql`lower(${items.name}) like ${p + "%"}`)), ne(items.source, "user"), isNotNull(items.makerVerifiedAt)))
        .orderBy(desc(items.makerVerifiedAt))
        .limit(100)
    : [];
  const waits = (m: { status: string }) => Number(m.status === "pending");
  const theirs = [...added.map((m) => ({ ...m, here: true })), ...linked.map((m) => ({ ...m, here: false }))]
    .map((m) => ({ ...m, by: byLogin.get(makerLogin(m.name)?.toLowerCase() ?? "") }))
    .sort((a, b) => waits(b) - waits(a) || b.at.getTime() - a.at.getTime());
  const since = new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10);
  const done = { label: t.admin.done, ask: t.admin.doneConfirm };
  const calls = await catalog.select().from(mcpCalls).where(gte(mcpCalls.day, since)).orderBy(desc(mcpCalls.day));
  return (
    <div className="max-w-4xl space-y-10 pt-6">
      <h1 className="text-2xl font-semibold">{t.admin.h1}</h1>
      <Daily title={t.admin.checkUsage} none={t.admin.checkNone} t={t} calls={calls} cols={CHECK_FROM.map((x) => [`check:${x}`, t.admin.checkFrom[x]])} />
      <Daily title={t.admin.mcpUsage} none={t.admin.mcpNone} t={t} calls={calls} cols={["search_catalog", "get_item", "get_install_plan", "check_servers"].map((x) => [x, x])} />
      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{fmt(t.submit.adminTitle, { n: theirs.length })}</h2>
        {theirs.length === 0 && <p className="text-muted">{t.submit.adminNone}</p>}
        <ul className="divide-y divide-line">
          {theirs.map((m) => (
            <li key={m.name} className="flex items-center gap-x-4 gap-y-2 py-2.5 text-[14px] max-sm:flex-wrap">
              <ServerIcon icon={m.icon} name={m.name} title={m.title} size={40} />
              <div className="min-w-0 flex-1 max-sm:basis-[calc(100%-56px)]">
                <p className="truncate font-medium">{m.title}</p>
                {/* A hidden one has no page: its repository instead. */}
                <a href={m.hiddenAt ? `https://github.com/${m.name.replace(/^io\.github\./, "")}` : `/servers/${m.name}`} target="_blank" rel="noreferrer" className="font-mono text-[13px] text-muted underline">
                  {m.name}
                </a>
                <p className="truncate text-muted">{m.description}</p>
                <p className="truncate text-muted">
                  {m.here ? t.submit.addedHere : t.submit.wasListed}
                  {m.by && (
                    <Link href={`/admin/user/${m.by.id}`} className="ml-3 underline">
                      {m.by.email}
                    </Link>
                  )}
                </p>
              </div>
              <span className="text-muted max-sm:ml-14" suppressHydrationWarning>
                {ago(m.at, lang)}
              </span>
              {m.here && (
                <form action={setHidden}>
                  <input type="hidden" name="name" value={m.name} />
                  <input type="hidden" name="hide" value={m.hiddenAt ? "0" : "1"} />
                  <button className={`press btn btn-sm ${m.hiddenAt ? "btn-soft" : "btn-danger"}`}>{m.status === "pending" ? t.submit.approve : m.hiddenAt ? t.admin.unhide : t.admin.hideNow}</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{fmt(t.admin.reports, { n: reports.length })}</h2>
        {reports.length === 0 && <p className="text-muted">{t.admin.noReports}</p>}
        <ul className="divide-y divide-line rounded-card border border-line">
          {reports.map((r) => (
            <li key={r.id} className="space-y-1 px-4 py-3 text-[14px]">
              <div className="flex flex-wrap items-center gap-x-3 text-muted">
                <span className="font-mono">{ticket(r.id)}</span>
                {r.reason && <span className="rounded-full border border-line px-2 text-[12px]">{t.request.reasons[r.reason as ReportReason] ?? r.reason}</span>}
                {r.item && <span className="font-mono text-fg">{r.item}</span>}
                <a href={`mailto:${r.email}`} className="underline">
                  {r.email}
                </a>
                <span suppressHydrationWarning>{ago(r.createdAt, lang)}</span>
              </div>
              <p className="whitespace-pre-wrap">{r.message}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {r.item && state.has(r.item) && (
                  <form action={setHidden}>
                    <input type="hidden" name="name" value={r.item} />
                    <input type="hidden" name="hide" value={state.get(r.item) ? "0" : "1"} />
                    <button className={`press btn btn-sm ${state.get(r.item) ? "btn-soft" : "btn-danger"}`}>
                      {state.get(r.item) ? t.admin.unhide : t.admin.hideNow}
                    </button>
                  </form>
                )}
                <DoneForm ids={[r.id]} {...done} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{fmt(t.admin.reviewReports, { n: flagged.length + flaggedReplies.length })}</h2>
        {flagged.length + flaggedReplies.length === 0 && <p className="text-muted">{t.admin.noReports}</p>}
        <ul className="divide-y divide-line rounded-card border border-line">
          {flagged.map((r) => (
            <li key={r.id} className="space-y-1 px-4 py-3 text-[14px]">
              <div className="flex flex-wrap items-center gap-x-3 text-muted">
                <span>{"★".repeat(r.rating)}</span>
                <span className="font-mono text-fg">{r.item}</span>
                <Link href={`/admin/user/${r.userId}`} className="underline">
                  {r.email}
                </Link>
                <span>{fmt(t.admin.flaggedTimes, { n: flags.filter((x) => Number(x.item) === r.id).length })}</span>
              </div>
              <p className="whitespace-pre-wrap">{r.body || "—"}</p>
              <ReviewHideForm id={r.id} hidden={!!r.hiddenAt} t={t} />
              <DoneForm ids={flags.filter((x) => Number(x.item) === r.id).map((x) => x.id)} {...done} />
            </li>
          ))}
          {flaggedReplies.map((r) => (
            <li key={`r${r.id}`} className="space-y-1 px-4 py-3 text-[14px]">
              <div className="flex flex-wrap items-center gap-x-3 text-muted">
                <span className="rounded-full border border-line px-2 text-[12px]">{t.admin.replyTag}</span>
                <Link href={`/admin/user/${r.userId}`} className="underline">
                  {r.email}
                </Link>
                <span>{fmt(t.admin.flaggedTimes, { n: replyFlags.filter((x) => Number(x.item) === r.id).length })}</span>
              </div>
              <p className="whitespace-pre-wrap">{r.body}</p>
              <ReviewHideForm id={r.id} hidden={!!r.hiddenAt} t={t} reply />
              <DoneForm ids={replyFlags.filter((x) => Number(x.item) === r.id).map((x) => x.id)} {...done} />
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{fmt(t.admin.waitlist, { n: waitlist.length })}</h2>
        {waitlist.length === 0 && <p className="text-muted">{t.admin.nobody}</p>}
        <ul className="divide-y divide-line rounded-card border border-line">
          {waitlist.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[14px]">
              <span>{r.email}</span>
              {r.message && <span className="text-muted">{r.message}</span>}
              <span className="ml-auto text-muted" suppressHydrationWarning>
                {ago(r.createdAt, lang)}
              </span>
              {byEmail.get(r.email.toLowerCase()) ? (
                <MakerButton a={byEmail.get(r.email.toLowerCase())!} t={t} />
              ) : (
                <span className="text-[12px] text-muted">{t.admin.noAccount}</span>
              )}
              <DoneForm ids={[r.id]} {...done} />
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{fmt(t.admin.accounts, { n: accounts.length })}</h2>
        <ul className="divide-y divide-line rounded-card border border-line">
          {accounts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[14px]">
              <Link href={`/admin/user/${a.id}`} className="underline">
                {a.email}
              </Link>
              {a.name && <span className="text-muted">{a.name}</span>}
              <span className="rounded-full border border-line px-2 text-[12px] text-muted">{t.admin.roles[a.role as keyof typeof t.admin.roles] ?? a.role}</span>
              <span className="ml-auto text-muted" suppressHydrationWarning>
                {ago(a.createdAt, lang)}
              </span>
              <MakerButton a={a} t={t} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

// Admin roles are left alone (only plain users and makers switch), so no button for them.
function MakerButton({ a, t }: { a: { id: string; role: string }; t: Awaited<ReturnType<typeof getT>> }) {
  if (a.role !== "user" && a.role !== "maker") return null;
  const maker = a.role === "maker";
  return (
    <form action={setMaker}>
      <input type="hidden" name="id" value={a.id} />
      <input type="hidden" name="maker" value={maker ? "0" : "1"} />
      <button className={"press btn btn-sm btn-soft"}>
        {maker ? t.admin.unmakeMaker : t.admin.makeMaker}
      </button>
    </form>
  );
}

// Daily counts, newest day first: one column per counter. Days with none of them are left out.
function Daily({ title, none, t, calls, cols }: { title: string; none: string; t: Dict; calls: (typeof mcpCalls.$inferSelect)[]; cols: [tool: string, label: string][] }) {
  const days = [...new Set(calls.filter((c) => cols.some(([x]) => x === c.tool)).map((c) => c.day))];
  const n = (day: string, tool: string) => calls.find((c) => c.day === day && c.tool === tool)?.calls ?? 0;
  return (
    <section className="space-y-3">
      <h2 className="text-[17px] font-semibold">{title}</h2>
      {days.length === 0 ? (
        <p className="text-muted">{none}</p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line">
          <table className="w-full whitespace-nowrap text-[14px] tabular-nums">
            <thead className="text-left text-muted">
              <tr>
                <th className="px-4 py-2 font-normal">{t.admin.mcpDay}</th>
                {cols.map(([x, label]) => (
                  <th key={x} className={`px-4 py-2 text-right font-normal ${label === x ? "font-mono" : ""}`}>
                    {label}
                  </th>
                ))}
                <th className="px-4 py-2 text-right font-normal">{t.admin.mcpTotal}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line border-t border-line">
              {days.map((d) => (
                <tr key={d}>
                  <td className="px-4 py-2 font-mono">{d}</td>
                  {cols.map(([x]) => (
                    <td key={x} className="px-4 py-2 text-right">
                      {n(d, x)}
                    </td>
                  ))}
                  <td className="px-4 py-2 text-right font-semibold">{cols.reduce((a, [x]) => a + n(d, x), 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
