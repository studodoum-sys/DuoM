"use client";

import { type ChangeEvent, useActionState, useState } from "react";
import { useI18n } from "@/app/i18n";
import { ICON_MAX } from "@/lib/maker";
import { type IconState, resetIcon, uploadIcon } from "./icon-actions";

export function IconEditor({ name, uploaded }: { name: string; uploaded: boolean }) {
  const { t } = useI18n();
  const [up, upload, uploading] = useActionState<IconState, FormData>(uploadIcon, {});
  const [rs, reset, resetting] = useActionState<IconState, FormData>(resetIcon, {});
  const [big, setBig] = useState(false);
  const error = big ? t.icon.tooBig : (up.error ?? rs.error);
  const msg = error ?? up.ok ?? rs.ok;
  function pick(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const over = (input.files?.[0]?.size ?? 0) > ICON_MAX;
    setBig(over);
    if (over) input.value = ""; // so the same file can be picked again once it is smaller
    else input.form?.requestSubmit();
  }
  return (
    <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted">
      <form action={upload} className="flex items-center gap-2">
        <input type="hidden" name="name" value={name} />
        <label className="cursor-pointer rounded-btn border border-line px-3 py-1 hover:border-muted hover:text-fg">
          {uploading ? t.icon.uploading : t.icon.upload}
          <input
            type="file"
            name="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={pick}
          />
        </label>
      </form>
      {uploaded && (
        <form action={reset}>
          <input type="hidden" name="name" value={name} />
          <button className="hover:text-fg">{resetting ? t.icon.resetting : t.icon.useAuto}</button>
        </form>
      )}
      <span>{t.icon.formats}</span>
      <span aria-live="polite" className={error ? "text-sev-high" : "text-fg"}>{msg}</span>
    </div>
  );
}
