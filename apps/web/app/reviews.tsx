import { connection } from "next/server";
import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import Link from "next/link";
import { getAccountsDb } from "@/db/client";
import { reviewReplies, reviews, user } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { ago } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { activeSuspension } from "@/lib/suspension";
import { deleteReply } from "./review-actions";
import { Avatar, ReplyBox, ReportReview, ReviewForm, Stars } from "./review-form";

// Ratings and reviews at the bottom of every item page, each with its replies. Hidden ones are left out.
export async function Reviews({ item }: { item: string }) {
  await connection(); // dates are read at request time
  const [t, lang, session] = await Promise.all([getT(), getLang(), getSession()]);
  const db = await getAccountsDb();
  const who = { name: user.name, image: user.image };
  const rows = await db
    .select({ id: reviews.id, rating: reviews.rating, body: reviews.body, updatedAt: reviews.updatedAt, userId: reviews.userId, ...who })
    .from(reviews)
    .innerJoin(user, eq(user.id, reviews.userId))
    .where(and(eq(reviews.item, item), isNull(reviews.hiddenAt)))
    .orderBy(desc(reviews.updatedAt))
    .limit(100);
  const replies = rows.length
    ? await db
        .select({ id: reviewReplies.id, reviewId: reviewReplies.reviewId, body: reviewReplies.body, createdAt: reviewReplies.createdAt, userId: reviewReplies.userId, ...who })
        .from(reviewReplies)
        .innerJoin(user, eq(user.id, reviewReplies.userId))
        .where(and(inArray(reviewReplies.reviewId, rows.map((r) => r.id)), isNull(reviewReplies.hiddenAt)))
        .orderBy(asc(reviewReplies.createdAt))
    : [];
  const avg = rows.length ? rows.reduce((a, r) => a + r.rating, 0) / rows.length : 0;
  const me = session?.user.id;
  const mine = me && rows.find((r) => r.userId === me);
  const ban = me && (await activeSuspension(me));
  const name = (n: string | null) => n || t.reviews.anonymous;
  const path = item.startsWith("skill/") || item.startsWith("stack/") || item.startsWith("rule/") ? item : `servers/${item}`;

  return (
    <section id="reviews" className="space-y-4 border-t border-line pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-[18px] font-semibold">{t.reviews.title}</h2>
        {rows.length > 0 && (
          <div className="flex items-center gap-2 text-[14px]">
            <span className="text-[22px] font-semibold leading-none">{avg.toFixed(1)}</span>
            <Stars value={Math.round(avg)} />
            <span className="text-muted">{fmt(t.reviews.count, { n: rows.length })}</span>
          </div>
        )}
      </div>

      {!session ? (
        <p className="rounded-card border border-dashed border-line px-4 py-3 text-[14px] text-muted">
          <Link href={`/sign-in?next=${encodeURIComponent(`/${path}#reviews`)}`} className="text-fg underline">
            {t.reviews.signInLink}
          </Link>{" "}
          {t.reviews.signInToWrite}
        </p>
      ) : ban ? (
        <p className="rounded-lg border border-sev-high/40 bg-sev-high/5 px-4 py-3 text-[14px] text-sev-high">
          {fmt(ban.until ? t.reviews.suspendedUntil : t.reviews.suspendedForever, { date: ban.until?.toISOString().slice(0, 10) ?? "", reason: ban.reason })}
        </p>
      ) : (
        <div className="flex gap-3">
          <Avatar name={session.user.name || session.user.email} image={session.user.image ?? null} size={36} />
          <div className="min-w-0 flex-1">
            <ReviewForm item={item} mine={mine ? { id: mine.id, rating: mine.rating, body: mine.body } : null} />
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <p className="text-[14px] text-muted">{t.reviews.none}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-card border border-line bg-surface p-4">
              <div className="flex gap-3">
                <Avatar name={name(r.name)} image={r.image} size={36} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-[14px]">
                    <span className="font-medium">{name(r.name)}</span>
                    {r.userId === me && <span className="rounded-full border border-line px-1.5 text-[11px] text-muted">{t.reviews.you}</span>}
                    <span className="text-muted">·</span>
                    <span className="text-[13px] text-muted" suppressHydrationWarning>
                      {ago(r.updatedAt, lang)}
                    </span>
                  </div>
                  <Stars value={r.rating} />
                  {r.body && <p className="whitespace-pre-wrap pt-1 text-[14px] leading-relaxed">{r.body}</p>}
                  <div className="flex flex-wrap items-center gap-x-4 pt-1 text-muted">
                    <ReplyBox reviewId={r.id} signedIn={!!session && !ban} />
                    {me && r.userId !== me && <ReportReview id={r.id} />}
                  </div>

                  {replies.some((x) => x.reviewId === r.id) && (
                    <ul className="mt-3 space-y-3 border-l-2 border-line pl-4">
                      {replies
                        .filter((x) => x.reviewId === r.id)
                        .map((x) => (
                          <li key={x.id} className="flex gap-2.5">
                            <Avatar name={name(x.name)} image={x.image} size={28} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 text-[13px]">
                                <span className="font-medium">{name(x.name)}</span>
                                {x.userId === r.userId && <span className="rounded-full border border-line px-1.5 text-[11px] text-muted">{t.reviews.author}</span>}
                                <span className="text-muted" suppressHydrationWarning>
                                  {ago(x.createdAt, lang)}
                                </span>
                                {x.userId === me ? (
                                  <form action={deleteReply}>
                                    <input type="hidden" name="id" value={x.id} />
                                    <button className="text-[12px] text-muted hover:text-fg">{t.reviews.remove}</button>
                                  </form>
                                ) : (
                                  me && (
                                    <span className="text-muted">
                                      <ReportReview id={x.id} reply />
                                    </span>
                                  )
                                )}
                              </div>
                              <p className="whitespace-pre-wrap text-[14px] leading-relaxed">{x.body}</p>
                            </div>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
