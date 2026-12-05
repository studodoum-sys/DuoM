"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { REPORT_REASONS } from "@/lib/requests";
import { fmt } from "@/lib/i18n/config";
import { Field, inputCls } from "./field";
import { useI18n } from "./i18n";
import { sendRequest } from "./request-actions";

export function RequestForm({ kind, item, email, placeholder, done }: { kind: "waitlist" | "report"; item?: string; email?: string; placeholder: string; done: string }) {
  const [state, action, pending] = useActionState(sendRequest, {});
  const { t } = useI18n();
  const r = t.request;
  const marks = { required: r.required, optional: r.optional };
  const v = state.values;

  if (state.ok)
    return (
      <div role="status" className="space-y-2 rounded-card border border-line bg-surface px-5 py-4">
        <p className="text-[15px] font-semibold">{state.updated ? r.updated : done}</p>
        {state.ticket && <p className="text-muted">{rich(fmt(r.ticket, { id: state.ticket }), state.ticket)}</p>}
        {kind === "report" && <p className="text-muted">{r.responseTime}</p>}
      </div>
    );

  return (
    <form action={action} noValidate className="space-y-5">
      <input type="hidden" name="kind" value={kind} />
      {/* Honeypot: off-screen and skipped by keyboard and screen readers; only bots fill it. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px opacity-0" />

      {kind === "report" && (
        <>
          <Field label={r.itemLabel} marks={marks} hint={r.itemHint} error={state.errors?.item}>
            {(p) => <ItemInput {...p} defaultValue={v?.item ?? item} placeholder={r.itemPlaceholder} />}
          </Field>
          <fieldset className="space-y-2" aria-invalid={state.errors?.reason ? true : undefined}>
            <legend className="mb-1.5 text-[13px] font-medium">
              {r.reasonLabel} <span className="font-normal text-muted">{r.required}</span>
            </legend>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {REPORT_REASONS.map((id) => (
                <label key={id} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 py-2 text-[14px] has-[:checked]:border-fg/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                  <input type="radio" name="reason" value={id} defaultChecked={v?.reason === id} className="peer sr-only" />
                  <span aria-hidden className="grid h-4 w-4 place-items-center rounded-full border border-muted peer-checked:border-accent peer-checked:[&>span]:block">
                    <span className="hidden h-2 w-2 rounded-full bg-accent" />
                  </span>
                  {r.reasons[id]}
                </label>
              ))}
            </div>
            {state.errors?.reason && (
              <p role="alert" className="text-[12px] text-sev-high">
                {state.errors.reason}
              </p>
            )}
          </fieldset>
        </>
      )}

      <Field label={r.email} required marks={marks} hint={r.emailHint} error={state.errors?.email}>
        {(p) => <input {...p} name="email" type="email" required autoComplete="email" defaultValue={v?.email ?? email} className={inputCls} />}
      </Field>
      <Field label={kind === "report" ? r.messageLabel : r.noteLabel} required={kind === "report"} marks={marks} error={state.errors?.message}>
        {(p) => <textarea {...p} name="message" rows={5} required={kind === "report"} defaultValue={v?.message} placeholder={placeholder} className={inputCls} />}
      </Field>

      {state.error && (
        <p role="alert" className="text-[13px] text-sev-high">
          {state.error}
        </p>
      )}
      <p className="text-[12px] text-muted">
        {r.privacyLine}{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-fg">
          {r.privacyLink}
        </Link>
      </p>
      <button disabled={pending} className="press h-11 rounded-full bg-accent px-6 text-[15px] font-semibold text-on-accent hover:opacity-90 disabled:opacity-50">
        {pending ? r.sending : r.send}
      </button>
    </form>
  );
}

// Bold the ticket number inside the sentence.
function rich(s: string, bold: string) {
  const [a, b] = s.split(bold);
  return (
    <>
      {a}
      <strong className="font-mono text-fg">{bold}</strong>
      {b}
    </>
  );
}

// Suggests real items as you type (the public list API); the server still checks the name exists.
function ItemInput({ defaultValue, placeholder, ...p }: { id: string; defaultValue?: string; placeholder: string }) {
  const [q, setQ] = useState(defaultValue ?? "");
  const [opts, setOpts] = useState<{ name: string; title: string }[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/v1/items?type=all&all=1&q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .then((d: { items: { name: string; title: string }[] }) => setOpts(d.items.slice(0, 8)))
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [q]);
  return (
    <>
      <input {...p} name="item" list={`${p.id}-list`} value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoComplete="off" className={`${inputCls} font-mono text-[14px]`} />
      <datalist id={`${p.id}-list`}>
        {opts.map((o) => (
          <option key={o.name} value={o.name}>
            {o.title}
          </option>
        ))}
      </datalist>
    </>
  );
}
