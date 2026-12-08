"use client";

import { useActionState, useState, useTransition } from "react";
import { useI18n } from "@/app/i18n";
import { deleteReview, reportReview, saveReview, type ReviewState } from "./review-actions";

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

export function ReportReview({ id }: { id: number }) {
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
          await reportReview(f);
          setDone(true);
        })
      }
      className="text-[12px] hover:text-fg"
    >
      {t.reviews.report}
    </button>
  );
}
