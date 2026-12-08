"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { keySnippets } from "@/lib/key-snippets";
import { Code, CopyButton } from "@/app/code";
import { Field } from "@/app/field";
import { useI18n } from "@/app/i18n";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { createKeyAction, type CreateState } from "./actions";


// Like an API platform's keys page: the title and a "Create new secret key" button on top, the keys in a table.
// Creating happens in a dialog, which shows the new key once, with the setup for each tool filled in with it.
export function KeysWorkspace({ site, list, canCreate }: { site: string; list: React.ReactNode; canCreate: boolean }) {
  const [state, action, pending] = useActionState<CreateState, FormData>(createKeyAction, {});
  // The key a user said they saved: hidden again. A new key replaces it.
  const [dismissed, setDismissed] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  const EXPIRY = [
    ["30", t.keys.days30],
    ["90", t.keys.days90],
    ["never", t.keys.noExpiry],
  ] as const;
  const shown = state.key && state.key !== dismissed ? state.key : null;
  const close = () => (shown && setDismissed(shown), dialog.current?.close());

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold">{t.keys.yourKeys}</h2>
        <button
          disabled={!canCreate}
          onClick={() => dialog.current?.showModal()}
          className="press inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-[14px] font-medium text-on-accent hover:opacity-90 disabled:opacity-40"
        >
          <span aria-hidden className="text-[18px] leading-none">+</span> {t.keys.createSecret}
        </button>
      </div>
      {list}
      <dialog ref={dialog} onClose={() => shown && setDismissed(shown)} className="m-auto max-h-[calc(100dvh-2rem)] w-[min(640px,calc(100%-2rem))] rounded-2xl border border-line bg-bg p-0 text-fg backdrop:bg-black/60">
        {shown ? (
          <div className="space-y-2 pb-6">
            <NewKey keyText={shown} onDone={close} />
            <div className="px-6">
              <UsePanel site={site} keyText={shown} />
            </div>
          </div>
        ) : (
          <form action={action} className="space-y-5 p-6">
            <div>
              <h2 className="text-[18px] font-semibold">{t.keys.createSecret}</h2>
              <p className="mt-1 text-[14px] text-muted">{t.keys.createBody}</p>
            </div>
            <Field label={t.keys.name} marks={{ required: t.request.required, optional: t.request.optional }} hint={t.keys.autoNameHint}>
              {(p) => <input {...p} name="name" maxLength={60} placeholder={t.keys.namePlaceholder} className="h-10 w-full rounded-lg border border-line bg-bg px-3 text-[14px] text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none" />}
            </Field>
            <fieldset className="space-y-1.5">
              <legend className="text-[13px] font-medium">{t.keys.expiresAfter}</legend>
              <div className="flex flex-wrap gap-2">
                {EXPIRY.map(([v, label]) => (
                  <label key={v} className="cursor-pointer">
                    <input type="radio" name="expires" value={v} defaultChecked={v === "90"} className="peer sr-only" />
                    <span className="press block rounded-full border border-line px-4 py-1.5 text-[13px] text-muted peer-checked:border-fg peer-checked:text-fg peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                      {label}
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-[12px] text-muted">{t.keys.safer}</p>
            </fieldset>
            {state.error && (
              <p role="alert" className="text-sev-high">
                {state.error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={close} className="press h-10 rounded-lg border border-line px-4 text-[14px] hover:bg-surface">
                {t.common.cancel}
              </button>
              <button disabled={pending} className="press h-10 rounded-lg bg-accent px-4 text-[14px] font-medium text-on-accent hover:opacity-90 disabled:opacity-50">
                {pending ? t.keys.creating : t.keys.createSecret}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}

// Shown once, right after creation: the whole key, a copy button and the warning. The right panel fills it in.
function NewKey({ keyText, onDone }: { keyText: string; onDone: () => void }) {
  const keyRef = useRef<HTMLElement>(null);
  const { t } = useI18n();
  return (
    <div className="fade-in space-y-4 p-6">
      <h2 className="text-[16px] font-semibold">{t.keys.newKey}</h2>
      <div className="flex items-center gap-2 rounded-lg border border-line bg-bg py-1.5 pl-3 pr-1.5">
        <code ref={keyRef} className="min-w-0 flex-1 break-all font-mono text-[14px]">
          {keyText}
        </code>
        <CopyButton text={keyText} target={keyRef} />
      </div>
      <p className="flex gap-2 text-[13px] text-sev-medium">
        <span aria-hidden>▲</span>
        {t.keys.copyNow}
      </p>
      <button onClick={onDone} className="press h-10 rounded-lg bg-accent px-5 text-[14px] font-medium text-on-accent hover:opacity-90">
        {t.keys.savedIt}
      </button>
    </div>
  );
}

function UsePanel({ site, keyText }: { site: string; keyText: string }) {
  const { t } = useI18n();
  const snippets = keySnippets(site, keyText);
  const [tab, setTab] = useState(snippets[0].id);
  const s = snippets.find((x) => x.id === tab)!;
  return (
    <aside className="min-w-0 space-y-3 rounded-card border border-line bg-surface p-5">
      <h2 className="text-[16px] font-semibold">{t.keys.useIt}</h2>
      <p className="text-[13px] text-muted">{t.keys.filledIn}</p>
      <div role="tablist" aria-label={t.keys.whereAria} className="flex flex-wrap gap-1.5">
        {snippets.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => setTab(x.id)}
            className={`press rounded-full border px-3 py-1 text-[13px] ${tab === x.id ? "border-fg text-fg" : "border-line text-muted hover:text-fg"}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div key={tab} className="fade-in" role="tabpanel">
        <Code text={s.text} label={s.file ?? t.install.runInTerminal} wrap />
      </div>
      <p className="text-[12px] text-muted">
        {rich(t.keys.note, {
          docs: (
            <Link href="/docs#api-keys" className="underline">
              {t.keys.docsLink}
            </Link>
          ),
        })}
      </p>
    </aside>
  );
}

// Revoking can't be undone, so it asks first. Cancel leaves the key working.
export function RevokeButton({ name }: { name: string }) {
  const { t } = useI18n();
  return (
    <button
      aria-label={`${t.keys.revoke}: ${name}`}
      title={t.keys.revoke}
      className="press grid size-8 place-items-center rounded-md text-sev-high hover:bg-sev-high/10"
      onClick={(e) => {
        if (!confirm(fmt(t.keys.revokeConfirm, { name }))) e.preventDefault();
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
      </svg>
    </button>
  );
}
