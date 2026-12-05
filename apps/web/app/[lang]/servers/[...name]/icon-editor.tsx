"use client";

import { useActionState } from "react";
import { useI18n } from "@/app/i18n";
import { type IconState, resetIcon, uploadIcon } from "./icon-actions";

export function IconEditor({ name, uploaded }: { name: string; uploaded: boolean }) {
  const { t } = useI18n();
  const [up, upload, uploading] = useActionState<IconState, FormData>(uploadIcon, {});
  const [rs, reset, resetting] = useActionState<IconState, FormData>(resetIcon, {});
  const msg = up.error ?? rs.error ?? up.ok ?? rs.ok;
  return (
    <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted">
      <form action={upload} className="flex items-center gap-2">
        <input type="hidden" name="name" value={name} />
        <label className="cursor-pointer rounded-full border border-line px-3 py-1 hover:border-muted hover:text-fg">
          {uploading ? t.icon.uploading : t.icon.upload}
          <input
            type="file"
            name="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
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
      {msg && <span className={up.error || rs.error ? "text-sev-high" : "text-fg"}>{msg}</span>}
    </div>
  );
}
