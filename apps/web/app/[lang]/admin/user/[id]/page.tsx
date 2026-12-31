import { connection } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAccountsDb } from "@/db/client";
import { apiKeys, reviewReplies, reviews, suspensions, user } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { ago, avatarUrl } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { isAdmin } from "@/lib/permissions";
import { Avatar } from "@/app/profile-menu";
import { dropUserPicture, liftSuspension, suspendUser } from "../../actions";
import { ReviewHideForm } from "../../review-hide-form";

export async function generateMetadata() {
  return { title: (await getT()).meta.admin };
}

export default function AdminUserPage({ params }: PageProps<"/[lang]/admin/user/[id]">) {
  return (
    <Suspense fallback={null}>
      <UserDetail id={params.then((p) => p.id)} />
    </Suspense>
  );
}

// One account for admins: who it is, every review it wrote (hidden ones too) and every suspension with its reason.
async function UserDetail({ id: pending }: { id: Promise<string> }) {
  await connection(); // dates are read at request time
  const [session, t, lang, id] = await Promise.all([getSession(), getT(), getLang(), pending]);
  if (!isAdmin(session?.user)) notFound();
  const db = await getAccountsDb();
  const [u] = await db.select().from(user).where(eq(user.id, id));
  if (!u) notFound();
  const [list, bans, keys, replies] = await Promise.all([
    db.select().from(reviews).where(eq(reviews.userId, id)).orderBy(desc(reviews.updatedAt)),
    db.select().from(suspensions).where(eq(suspensions.userId, id)).orderBy(desc(suspensions.createdAt)),
    db.$count(apiKeys, and(eq(apiKeys.userId, id), isNull(apiKeys.revokedAt))),
    db.select().from(reviewReplies).where(eq(reviewReplies.userId, id)).orderBy(desc(reviewReplies.createdAt)),
  ]);
  const now = new Date();
  const active = (b: (typeof bans)[number]) => !b.liftedAt && (!b.until || b.until > now);
  const date = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : t.admin.forever);

  return (
    <div className="max-w-4xl space-y-8 pt-6">
      <Link href="/admin" className="text-[14px] text-muted hover:text-fg">
        ← {t.admin.h1}
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">{u.name || u.email}</h1>
        <p className="text-muted">
          {u.email} · {t.admin.roles[u.role as keyof typeof t.admin.roles] ?? u.role} · {fmt(t.admin.joined, { when: ago(u.createdAt, lang) })} · {fmt(t.admin.activeKeys, { n: keys })}
          {bans.some(active) && <span className="ml-2 rounded-full border border-sev-high/50 px-2 text-[12px] text-sev-high">{t.admin.suspended}</span>}
        </p>
        {avatarUrl(u.image) && (
          <form action={dropUserPicture} className="flex items-center gap-3 pt-2">
            <input type="hidden" name="id" value={u.id} />
            <Avatar name={u.name || u.email} image={u.image} size={48} />
            <button className="press btn btn-sm btn-soft">{t.admin.dropPicture}</button>
          </form>
        )}
      </header>

      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{t.admin.suspensions}</h2>
        {!isAdmin(u) && (
          <form action={suspendUser} className="flex flex-wrap items-center gap-2 rounded-card border border-line p-3">
            <input type="hidden" name="id" value={u.id} />
            <select name="days" className="h-10 rounded-field border border-line bg-bg px-2 text-[14px]">
              <option value="7">{t.admin.days7}</option>
              <option value="30">{t.admin.days30}</option>
              <option value="forever">{t.admin.forever}</option>
            </select>
            <input name="reason" required maxLength={500} placeholder={t.admin.suspendReason} className="h-10 min-w-[240px] flex-1 rounded-field border border-line bg-bg px-2 text-[14px]" />
            <button className="press btn btn-danger">{t.admin.suspend}</button>
          </form>
        )}
        {bans.length === 0 ? (
          <p className="text-muted">{t.admin.noSuspensions}</p>
        ) : (
          <ul className="divide-y divide-line rounded-card border border-line">
            {bans.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-x-3 px-4 py-2.5 text-[14px]">
                <span className={active(b) ? "text-sev-high" : "text-muted"}>{active(b) ? t.admin.suspended : b.liftedAt ? t.admin.lifted : t.admin.ended}</span>
                <span>{b.reason}</span>
                <span className="text-muted">
                  {b.createdAt.toISOString().slice(0, 10)} → {date(b.until)}
                </span>
                {active(b) && (
                  <form action={liftSuspension} className="ml-auto">
                    <input type="hidden" name="id" value={b.id} />
                    <button className="press btn btn-sm btn-soft">{t.admin.lift}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{fmt(t.admin.userReviews, { n: list.length })}</h2>
        {list.length === 0 ? (
          <p className="text-muted">{t.admin.nobody}</p>
        ) : (
          <ul className="divide-y divide-line rounded-card border border-line">
            {list.map((r) => (
              <li key={r.id} className="space-y-1 px-4 py-3 text-[14px]">
                <div className="flex flex-wrap items-center gap-x-3 text-muted">
                  <span>{"★".repeat(r.rating)}</span>
                  <span className="font-mono text-fg">{r.item}</span>
                  <span suppressHydrationWarning>{ago(r.updatedAt, lang)}</span>
                  {r.hiddenAt && <span className="text-sev-high">{fmt(t.admin.hiddenBecause, { reason: r.hiddenReason ?? "" })}</span>}
                </div>
                <p className="whitespace-pre-wrap">{r.body || "—"}</p>
                <ReviewHideForm id={r.id} hidden={!!r.hiddenAt} t={t} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{fmt(t.admin.userReplies, { n: replies.length })}</h2>
        {replies.length === 0 ? (
          <p className="text-muted">{t.admin.nobody}</p>
        ) : (
          <ul className="divide-y divide-line rounded-card border border-line">
            {replies.map((r) => (
              <li key={r.id} className="space-y-1 px-4 py-3 text-[14px]">
                <div className="flex flex-wrap items-center gap-x-3 text-muted">
                  <span suppressHydrationWarning>{ago(r.createdAt, lang)}</span>
                  {r.hiddenAt && <span className="text-sev-high">{fmt(t.admin.hiddenBecause, { reason: r.hiddenReason ?? "" })}</span>}
                </div>
                <p className="whitespace-pre-wrap">{r.body}</p>
                <ReviewHideForm id={r.id} hidden={!!r.hiddenAt} t={t} reply />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
