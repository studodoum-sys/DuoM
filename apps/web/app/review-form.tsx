"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { useI18n } from "@/app/i18n";
import { avatarUrl } from "@/lib/format";
import { deleteReview, reportReply, reportReview, saveReply, saveReview, type ReplyState, type ReviewState } from "./review-actions";

// Ratings are not a risk signal, so no color: filled stars in the text color, empty ones faint.
export function Stars({ value, size = 13 }: { value: number; size?: number }) {
  return (
    <span role="img" aria-label={`${value}/5`} className="shrink-0 leading-none tracking-[0.06em]" style={{ fontSize: size }}>
      <span className="text-fg">{"★".repeat(value)}</span>
      <span className="text-muted opacity-35">{"★".repeat(5 - value)}</span>
    </span>
  );
}

// The writing area is one soft block (no outline): a one-line prompt until a star or the prompt is clicked.
const BLOCK = "rounded-card bg-surface";

function StarPicker({ value, onPick }: { value: number; onPick: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <span className="flex shrink-0 text-[20px] leading-none" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n}/5`}
          aria-pressed={value === n}
          onClick={() => onPick(n)}
          onMouseEnter={() => setHover(n)}
          className={`px-[1px] transition-colors ${(hover || value) >= n ? "text-fg" : "text-muted opacity-35 hover:opacity-70"}`}
        >
          ★
        </button>
      ))}
    </span>
  );
}

// No review yet, which is nearly every page: one quiet line instead of a titled block.
function EmptyLine({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="flex items-baseline justify-between gap-4 text-[14px]">
      <h2 className="font-semibold">
        {t.reviews.title}{" "}
        <span className="ml-1.5 font-normal text-muted">{t.reviews.none}</span>
      </h2>
      {children}
    </div>
  );
}
const WRITE = "-my-2 shrink-0 py-2 underline decoration-line underline-offset-4 transition-colors hover:decoration-current";

// Signed out: the same prompt, leading to sign-in and back here.
export function ReviewPrompt({ href, empty }: { href: string; empty: boolean }) {
  const { t } = useI18n();
  if (empty)
    return (
      <EmptyLine>
        <Link href={href} className={WRITE}>
          {t.reviews.write}
        </Link>
      </EmptyLine>
    );
  return (
    <Link href={href} className={`${BLOCK} flex items-center justify-between gap-4 px-4 py-3.5 text-[14px] text-muted transition-colors hover:text-fg`}>
      <span>{t.reviews.promptSignIn}</span>
      <Stars value={0} size={20} />
    </Link>
  );
}

// Writing or editing your own review. What you typed stays after an error; the error shows in red under the box.
export function ReviewForm({ item, mine, empty }: { item: string; mine: { id: number; rating: number; body: string } | null; empty: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ReviewState, FormData>(async (prev, f) => {
    const r = await saveReview(prev, f);
    if (r.ok) setOpen(false);
    return r;
  }, {});
  const [rating, setRating] = useState(Number(state.values?.rating) || mine?.rating || 0);
  const pick = (n: number) => (setRating(n), setOpen(true));
  const remove = async (f: FormData) => {
    await deleteReview(f);
    setRating(0);
    setOpen(false);
  };

  if (!open && empty)
    return (
      <EmptyLine>
        <button type="button" onClick={() => setOpen(true)} className={WRITE}>
          {t.reviews.write}
        </button>
      </EmptyLine>
    );

  if (!open)
    return (
      <div className={`${BLOCK} flex items-center justify-between gap-4 px-4 py-3`}>
        <button type="button" onClick={() => setOpen(true)} className="min-w-0 text-left text-[14px] text-muted transition-colors hover:text-fg">
          {mine ? (
            <>
              {t.reviews.yours} <span className="text-fg underline decoration-line underline-offset-4">{t.reviews.edit}</span>
            </>
          ) : (
            t.reviews.prompt
          )}
          {state.ok && <span className="ml-2 text-fg">{t.reviews.saved}</span>}
        </button>
        <StarPicker value={rating} onPick={pick} />
      </div>
    );

  return (
    <form action={action} className={`${BLOCK} fade-in px-4 pb-3 pt-3.5 focus-within:ring-1 focus-within:ring-line`}>
      <input type="hidden" name="item" value={item} />
      <input type="hidden" name="rating" value={rating || ""} />
      {/* A field, not the delete button's own name/value: React does not send those along with formAction. */}
      {mine && <input type="hidden" name="id" value={mine.id} />}
      <div className="flex items-center justify-between gap-4">
        <span className="text-[14px] font-medium">{mine ? t.reviews.yours : t.reviews.write}</span>
        <StarPicker value={rating} onPick={setRating} />
      </div>
      <textarea
        name="body"
        autoFocus
        maxLength={500}
        rows={3}
        defaultValue={state.values?.body ?? mine?.body ?? ""}
        placeholder={t.reviews.placeholder}
        aria-label={t.reviews.placeholder}
        aria-invalid={!!state.error}
        className="mt-3 block w-full resize-none bg-transparent text-[14px] leading-relaxed outline-none placeholder:text-muted"
      />
      {state.error && (
        <p role="alert" className="mt-1 text-[13px] text-sev-high">
          {state.error}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="mr-auto text-[12px] text-muted">{t.reviews.rules}</span>
        {mine && (
          <button formAction={remove} formNoValidate className="text-[13px] text-muted hover:text-sev-high">
            {t.reviews.remove}
          </button>
        )}
        <button type="button" onClick={() => setOpen(false)} className="text-[13px] text-muted hover:text-fg">
          {t.common.cancel}
        </button>
        <button disabled={pending || !rating} className="press btn btn-sm btn-main">
          {mine ? t.reviews.update : t.reviews.post}
        </button>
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
      className="py-1 text-[12px] hover:text-fg"
    >
      {t.reviews.report}
    </button>
  );
}

// Profile picture from Google or GitHub, else the first letter of the name on the surface tone.
export function Avatar({ name, image, size = 32 }: { name: string; image: string | null; size?: number }) {
  const style = { width: size, height: size };
  const src = avatarUrl(image);
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="" style={style} referrerPolicy="no-referrer" className="shrink-0 rounded-full bg-surface object-cover" />;
  return (
    <span aria-hidden style={{ ...style, fontSize: size * 0.42 }} className="grid shrink-0 place-items-center rounded-full bg-surface font-semibold text-muted">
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
      <button onClick={() => setOpen(true)} className="py-1 text-[12px] hover:text-fg">
        {t.reviews.reply}
      </button>
    );
  return (
    <form action={action} className="mt-1 w-full basis-full space-y-1.5">
      <input type="hidden" name="reviewId" value={reviewId} />
      <div className={`flex items-center gap-3 rounded-lg bg-surface pl-3 pr-2 focus-within:ring-1 ${state.error ? "ring-1 ring-sev-high" : "focus-within:ring-line"}`}>
        <input
          name="body"
          autoFocus
          maxLength={500}
          defaultValue={state.body ?? ""}
          placeholder={t.reviews.replyPlaceholder}
          aria-label={t.reviews.replyPlaceholder}
          aria-invalid={!!state.error}
          className="h-10 min-w-0 flex-1 bg-transparent text-[14px] text-fg outline-none placeholder:text-muted"
        />
        <button type="button" onClick={() => setOpen(false)} className="text-[13px] hover:text-fg">
          {t.common.cancel}
        </button>
        <button disabled={pending} className="press btn btn-sm btn-main">
          {t.reviews.post}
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
