import { connection } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { getAccountsDb } from "@/db/client";
import { reviews, user } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { ago } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { activeSuspension } from "@/lib/suspension";
import { ReportReview, ReviewForm, Stars } from "./review-form";

// Ratings and reviews at the bottom of every item page. Only shown reviews count toward the average.
export async function Reviews({ item }: { item: string }) {
  await connection(); // dates are read at request time
  const [t, lang, session] = await Promise.all([getT(), getLang(), getSession()]);
  const db = await getAccountsDb();
  const rows = await db
    .select({ id: reviews.id, rating: reviews.rating, body: reviews.body, updatedAt: reviews.updatedAt, userId: reviews.userId, name: user.name })
    .from(reviews)
    .innerJoin(user, eq(user.id, reviews.userId))
    .where(and(eq(reviews.item, item), isNull(reviews.hiddenAt)))
    .orderBy(desc(reviews.updatedAt))
    .limit(100);
  const avg = rows.length ? rows.reduce((a, r) => a + r.rating, 0) / rows.length : 0;
  const mine = session && rows.find((r) => r.userId === session.user.id);
  const ban = session && (await activeSuspension(session.user.id));

  return (
    <section id="reviews" className="space-y-4 border-t border-line pt-6">
      <h2 className="flex items-center gap-3 text-[18px] font-semibold">
        {t.reviews.title}
        {rows.length > 0 && (
          <span className="flex items-center gap-1.5 text-[14px] font-normal text-muted">
            <Stars value={Math.round(avg)} /> {fmt(t.reviews.summary, { avg: avg.toFixed(1), n: rows.length })}
          </span>
        )}
      </h2>
      {!session ? (
        <p className="text-[14px] text-muted">
          <Link href={`/sign-in?next=${encodeURIComponent(`/${item.startsWith("skill/") || item.startsWith("stack/") || item.startsWith("rule/") ? item : `servers/${item}`}#reviews`)}`} className="text-fg underline">
            {t.reviews.signInLink}
          </Link>{" "}
          {t.reviews.signInToWrite}
        </p>
      ) : ban ? (
        <p className="rounded-lg border border-sev-high/40 bg-sev-high/5 px-4 py-3 text-[14px] text-sev-high">
          {fmt(ban.until ? t.reviews.suspendedUntil : t.reviews.suspendedForever, { date: ban.until?.toISOString().slice(0, 10) ?? "", reason: ban.reason })}
        </p>
      ) : (
        <ReviewForm item={item} mine={mine ? { id: mine.id, rating: mine.rating, body: mine.body } : null} />
      )}
      {rows.length === 0 ? (
        <p className="text-[14px] text-muted">{t.reviews.none}</p>
      ) : (
        <ul className="divide-y divide-line rounded-card border border-line">
          {rows.map((r) => (
            <li key={r.id} className="space-y-1 px-4 py-3 text-[14px]">
              <div className="flex flex-wrap items-center gap-x-3 text-muted">
                <Stars value={r.rating} />
                <span className="text-fg">{r.name || t.reviews.anonymous}</span>
                <span suppressHydrationWarning>{ago(r.updatedAt, lang)}</span>
                {session && r.userId !== session.user.id && <ReportReview id={r.id} />}
              </div>
              {r.body && <p className="whitespace-pre-wrap">{r.body}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
