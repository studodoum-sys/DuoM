"use client";

import { useActionState, useState, useTransition } from "react";
import { useI18n } from "@/app/i18n";
import { deleteReview, reportReply, reportReview, saveReply, saveReview, type ReplyState, type ReviewState } from "./review-actions";

export function Stars({ value }: { value: number }) {
  return (
    <span aria-label={`${value}/5`} className="tracking-tight text-[#f5b301]">
      {"★".repeat(value)}
      <span className="text-line">{"★".repeat(5 - value)}</span>
    </span>
  );
}

// Writing or editing your own review. What you typed stays after an error; the error shows in red under the box.
export function ReviewForm({ item, mine }: { item: string; mine: { id: number; rating: number; body: string } | null }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<ReviewState, FormData>(saveReview, {});
  const [rating, setRating] = useState(Number(state.values?.rating) || mine?.rating || 0);
  const [hover, setHover] = useState(0);
  return (
    <form action={action} className="space-y-3 rounded-card border border-line p-4">
      <input type="hidden" name="item" value={item} />
      <input type="hidden" name="rating" value={rating || ""} />
      <div className="flex items-center gap-3">
        <span className="text-[14px] font-medium">{mine ? t.reviews.yours : t.reviews.write}</span>
        <div className="flex text-[22px] leading-none" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n}/5`}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              className={(hover || rating) >= n ? "text-[#f5b301]" : "text-line hover:text-muted"}
            >
              ★
            </button>
          ))}
        </div>
      </div>
      <textarea
        name="body"
        maxLength={500}
        rows={3}
        defaultValue={state.values?.body ?? mine?.body ?? ""}
        placeholder={t.reviews.placeholder}
        aria-invalid={!!state.error}
        className={`w-full rounded-lg border bg-bg px-3 py-2 text-[14px] outline-none focus:border-fg ${state.error ? "border-sev-high" : "border-line"}`}
      />
      {state.error && (
        <p role="alert" className="text-[13px] text-sev-high">
          {state.error}
        </p>
      )}
      {state.ok && !state.error && <p className="text-[13px] text-muted">{t.reviews.saved}</p>}
      <div className="flex items-center gap-2">
        <button disabled={pending} className="press h-9 rounded-lg bg-accent px-4 text-[14px] font-medium text-on-accent hover:opacity-90 disabled:opacity-40">
          {mine ? t.reviews.update : t.reviews.post}
        </button>
        {mine && (
          <button formAction={deleteReview} name="id" value={mine.id} formNoValidate className="press h-9 rounded-lg border border-line px-4 text-[14px] text-muted hover:text-fg">
            {t.reviews.remove}
          </button>
        )}
        <span className="ml-auto text-[12px] text-muted">{t.reviews.rules}</span>
      </div>
    </form>
  );
}

export function ReportReview({ id, reply }: { id: number; reply?: boolean }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (done) return <span className="text-[12px]">{t.reviews.reported}</span>;
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          const f = new FormData();
          f.set("id", String(id));
          await (reply ? reportReply : reportReview)(f);
          setDone(true);
        })
      }
      className="text-[12px] hover:text-fg"
    >
      {t.reviews.report}
    </button>
  );
}

// Profile picture from Google or GitHub, else the first letter of the name.
export function Avatar({ name, image, size = 32 }: { name: string; image: string | null; size?: number }) {
  const style = { width: size, height: size };
  // eslint-disable-next-line @next/next/no-img-element
  if (image?.startsWith("https://")) return <img src={image} alt="" style={style} referrerPolicy="no-referrer" className="shrink-0 rounded-full border border-line object-cover" />;
  return (
    <span aria-hidden style={{ ...style, fontSize: size * 0.45 }} className="grid shrink-0 place-items-center rounded-full border border-line bg-bg font-semibold text-muted">
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

// "Reply" opens a one-line box under the review. Same rules as reviews; the error shows in red, the text stays.
export function ReplyBox({ reviewId, signedIn }: { reviewId: number; signedIn: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ReplyState, FormData>(async (prev, f) => {
    const r = await saveReply(prev, f);
    if (r.ok) setOpen(false);
    return r;
  }, {});
  if (!signedIn) return null;
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="text-[12px] text-muted hover:text-fg">
        {t.reviews.reply}
      </button>
    );
  return (
    <form action={action} className="mt-2 w-full space-y-1.5">
      <input type="hidden" name="reviewId" value={reviewId} />
      <div className="flex gap-2">
        <input
          name="body"
          autoFocus
          maxLength={500}
          defaultValue={state.body ?? ""}
          placeholder={t.reviews.replyPlaceholder}
          aria-invalid={!!state.error}
          className={`h-9 min-w-0 flex-1 rounded-lg border bg-bg px-3 text-[14px] outline-none focus:border-fg ${state.error ? "border-sev-high" : "border-line"}`}
        />
        <button disabled={pending} className="press h-9 rounded-lg bg-accent px-3 text-[13px] font-medium text-on-accent hover:opacity-90 disabled:opacity-40">
          {t.reviews.post}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="press h-9 rounded-lg border border-line px-3 text-[13px] text-muted hover:text-fg">
          {t.common.cancel}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-[13px] text-sev-high">
          {state.error}
        </p>
      )}
    </form>
  );
}
