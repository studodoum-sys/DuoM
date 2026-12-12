"use client";

import { useActionState } from "react";
import { useI18n } from "@/app/i18n";
import { fmt } from "@/lib/i18n/config";
import { NOTE_MAX } from "@/lib/maker";
import { type IconState, saveNote } from "./icon-actions";

export function NoteEditor({ name, note }: { name: string; note: string | null }) {
  const { t } = useI18n();
  const [st, save, saving] = useActionState<IconState, FormData>(saveNote, {});
  return (
    <details className="text-[13px] text-muted">
      <summary className="w-fit cursor-pointer hover:text-fg">{t.maker.edit}</summary>
      <form action={save} className="mt-2 max-w-xl space-y-2">
        <input type="hidden" name="name" value={name} />
        <textarea
          name="note"
          defaultValue={note ?? ""}
          maxLength={NOTE_MAX}
          rows={4}
          aria-label={t.maker.edit}
          placeholder={t.maker.notePlaceholder}
          className="w-full rounded-card border border-line bg-surface p-3 text-fg outline-none focus:border-muted"
        />
        <p>{fmt(t.maker.noteHint, { n: NOTE_MAX })}</p>
        <div className="flex items-center gap-3">
          <button className="rounded-full border border-line px-3 py-1 hover:border-muted hover:text-fg">{saving ? t.maker.saving : t.maker.save}</button>
          {(st.error ?? st.ok) && <span className={st.error ? "text-sev-high" : "text-fg"}>{st.error ?? st.ok}</span>}
        </div>
      </form>
    </details>
  );
}
