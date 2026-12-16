import type { getT } from "@/lib/i18n/server";
import { setReplyHidden, setReviewHidden } from "./actions";

// Hiding asks for the reason the writer will see; showing again needs none.
export function ReviewHideForm({ id, hidden, t, reply }: { id: number; hidden: boolean; t: Awaited<ReturnType<typeof getT>>; reply?: boolean }) {
  return (
    <form action={reply ? setReplyHidden : setReviewHidden} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="hide" value={hidden ? "0" : "1"} />
      {!hidden && <input name="reason" required maxLength={300} placeholder={t.admin.hideReason} className="h-8 min-w-[220px] flex-1 rounded-field border border-line bg-bg px-2 text-[13px]" />}
      <button className={`press btn btn-sm ${hidden ? "btn-soft" : "btn-danger"}`}>
        {hidden ? t.admin.unhide : t.admin.hideReview}
      </button>
    </form>
  );
}
