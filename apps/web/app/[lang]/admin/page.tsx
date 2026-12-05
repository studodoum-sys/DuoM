import { desc, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { items, requests } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { ago } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { isAdmin } from "@/lib/permissions";
import { ticket, type ReportReason } from "@/lib/requests";
import { setHidden } from "./actions";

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
  const db = await getDb();
  // shortcut: newest 300, no paging or "handled" state; add both once there are more than a few hundred.
  const rows = await db.select().from(requests).orderBy(desc(requests.createdAt)).limit(300);
  const reports = rows.filter((r) => r.kind === "report");
  const waitlist = rows.filter((r) => r.kind === "waitlist");
  const names = [...new Set(reports.map((r) => r.item).filter((x): x is string => !!x))];
  const state = new Map(
    names.length ? (await db.select({ name: items.name, hiddenAt: items.hiddenAt }).from(items).where(inArray(items.name, names))).map((x) => [x.name, x.hiddenAt]) : [],
  );
  return (
    <div className="max-w-4xl space-y-10 pt-6">
      <h1 className="text-2xl font-semibold">{t.admin.h1}</h1>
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
              {r.item && state.has(r.item) && (
                <form action={setHidden}>
                  <input type="hidden" name="name" value={r.item} />
                  <input type="hidden" name="hide" value={state.get(r.item) ? "0" : "1"} />
                  <button className={`press mt-1 rounded-full border px-3 py-1 text-[12px] ${state.get(r.item) ? "border-line text-muted hover:text-fg" : "border-sev-high/50 text-sev-high hover:bg-sev-high/10"}`}>
                    {state.get(r.item) ? t.admin.unhide : t.admin.hideNow}
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{fmt(t.admin.waitlist, { n: waitlist.length })}</h2>
        {waitlist.length === 0 && <p className="text-muted">{t.admin.nobody}</p>}
        <ul className="divide-y divide-line rounded-card border border-line">
          {waitlist.map((r) => (
            <li key={r.id} className="flex flex-wrap gap-x-3 px-4 py-2.5 text-[14px]">
              <span>{r.email}</span>
              {r.message && <span className="text-muted">{r.message}</span>}
              <span className="ml-auto text-muted" suppressHydrationWarning>
                {ago(r.createdAt, lang)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
