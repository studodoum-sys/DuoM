import { connection } from "next/server";
import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { reviewReplies, reviews, user } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { ago } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { activeSuspension } from "@/lib/suspension";
import { deleteReply } from "./review-actions";
import { betaIsPublic, betaUser } from "@/lib/beta";
import { lastBeta } from "@/lib/beta-places";
import { makerPrefix } from "@/lib/maker";
import { reviewerIsPublic, reviewers } from "@/lib/reviewer";
import { isAdmin } from "@/lib/permissions";
import { NameMark } from "./name-mark";
import { Avatar, ReplyBox, ReportReview, ReviewForm, ReviewPrompt, Stars } from "./review-form";
import { Icon } from "@/app/material-icon";

// Ratings and reviews at the bottom of every item page, each with its replies. Hidden ones are left out.
export async function Reviews({ item }: { item: string }) {
  await connection(); // dates are read at request time
  const [t, lang, session] = await Promise.all([getT(), getLang(), getSession()]);
  const db = await getAccountsDb();
  const who = { name: user.name, image: user.image, login: user.githubLogin, joined: user.createdAt, role: user.role };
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
  const [last, many] = rows.length
    ? await Promise.all([lastBeta(), reviewerIsPublic() ? reviewers(db, [...new Set([...rows, ...replies].map((r) => r.userId))]) : undefined])
    : [];
  const avg = rows.length ? rows.reduce((a, r) => a + r.rating, 0) / rows.length : 0;
  const me = session?.user.id;
  const mine = me && rows.find((r) => r.userId === me);
  const ban = me && (await activeSuspension(me));
  const name = (n: string | null) => n || t.reviews.anonymous;
  const path = item.startsWith("skill/") || item.startsWith("stack/") || item.startsWith("rule/") ? item : `servers/${item}`;

  const isMaker = (login: string | null) => {
    const p = makerPrefix(login);
    return !!p && item.toLowerCase().startsWith(p);
  };
  // Who someone is here, as quiet text after the name: you, the review's author (in replies), the item's maker.
  const tags = (p: { userId: string; login: string | null }, authorId?: string) =>
    [isMaker(p.login) && t.reviews.maker, authorId && p.userId === authorId && t.reviews.author, p.userId === me && t.reviews.you].filter(Boolean) as string[];
  const Who = ({ n, by, list, at, small }: { n: string | null; by: { userId: string; joined: Date; role: string }; list: string[]; at: Date; small?: boolean }) => (
    <span className={`flex min-w-0 flex-wrap items-baseline gap-x-1.5 ${small ? "text-[13px]" : "text-[14px]"}`}>
      <span className="font-medium">{name(n)}</span>
      {isAdmin(by) ? (
        <NameMark kind="admin" label={t.nav.adminHint} />
      ) : (
        <>
          {betaIsPublic() && betaUser(by.joined, last) && <NameMark kind="beta" label={t.nav.betaUserHint} />}
          {many?.has(by.userId) && <NameMark kind="reviewer" label={t.nav.reviewerHint} />}
        </>
      )}
      {list.map((x) => (
        <span key={x} className={`flex items-center gap-0.5 text-[12px] ${x === t.reviews.maker ? "font-medium text-fg" : "text-muted"}`}>
          {x === t.reviews.maker && (
            <Icon name="check" size={13} />
          )}
          {x}
        </span>
      ))}
      <span className="text-[12px] text-muted" suppressHydrationWarning>
        · {ago(at, lang)}
      </span>
    </span>
  );
  const signIn = `/sign-in?next=${encodeURIComponent(`/${path}#reviews`)}`;

  return (
    <section id="reviews" className="border-t border-line pt-8">
      <div className="space-y-5">
      {(rows.length > 0 || ban) && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 className="text-[20px] font-semibold">{t.reviews.title}</h2>
          {rows.length > 0 && (
            <div className="flex items-center gap-2.5 text-[13px] text-muted">
              <span className="text-[20px] font-semibold leading-none text-fg">{avg.toFixed(1)}</span>
              <Stars value={Math.round(avg)} size={15} />
              <span>{rows.length === 1 ? t.reviews.countOne : fmt(t.reviews.count, { n: rows.length })}</span>
            </div>
          )}
        </div>
      )}

      {!session ? (
        <ReviewPrompt href={signIn} empty={!rows.length} />
      ) : ban ? (
        <p className="rounded-card bg-sev-high/10 px-4 py-3 text-[14px] text-sev-high">
          {fmt(ban.until ? t.reviews.suspendedUntil : t.reviews.suspendedForever, { date: ban.until?.toISOString().slice(0, 10) ?? "", reason: ban.reason })}
        </p>
      ) : (
        <ReviewForm item={item} mine={mine ? { id: mine.id, rating: mine.rating, body: mine.body } : null} empty={!rows.length} />
      )}

      {rows.length > 0 && (
        <ul className="divide-y divide-line">
          {rows.map((r) => {
            const thread = replies.filter((x) => x.reviewId === r.id);
            return (
              <li key={r.id} className="flex gap-3 py-5 first:pt-1">
                <Avatar name={name(r.name)} image={r.image} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <Who n={r.name} by={r} list={tags(r)} at={r.updatedAt} />
                    <Stars value={r.rating} />
                  </div>
                  {r.body && <p className="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed">{r.body}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 text-muted">
                    <ReplyBox reviewId={r.id} signedIn={!!session && !ban} />
                    {me && r.userId !== me && <ReportReview id={r.id} />}
                  </div>

                  {thread.length > 0 && (
                    <ul className="mt-4 space-y-4">
                      {thread.map((x) => (
                        <li key={x.id} className="flex gap-2.5">
                          <Avatar name={name(x.name)} image={x.image} size={24} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-3">
                              <Who n={x.name} by={x} list={tags(x, r.userId)} at={x.createdAt} small />
                              <span className="text-muted">
                                {x.userId === me ? (
                                  <form action={deleteReply}>
                                    <input type="hidden" name="id" value={x.id} />
                                    <button className="text-[12px] hover:text-fg">{t.reviews.remove}</button>
                                  </form>
                                ) : (
                                  me && <ReportReview id={x.id} reply />
                                )}
                              </span>
                            </div>
                            <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed">{x.body}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      </div>
    </section>
  );
}
