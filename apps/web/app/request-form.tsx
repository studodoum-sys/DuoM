"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { REPORT_REASONS } from "@/lib/requests";
import { fmt } from "@/lib/i18n/config";
import { Field, inputCls } from "./field";
import { useI18n } from "./i18n";
import { loadServers } from "./actions";
import { sendRequest, type RequestState } from "./request-actions";

// A report written before signing in: kept in this tab until it is sent, because Google and GitHub sign-in leave the page.
const DRAFT = "duom.report";
const none = () => () => {};

export function RequestForm({ kind, item, email, placeholder, done }: { kind: "waitlist" | "report"; item?: string; email?: string; placeholder: string; done: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (was: RequestState, f: FormData) => {
    const now = await sendRequest(was, f);
    if (now.signIn && now.values) {
      sessionStorage.setItem(DRAFT, new URLSearchParams(now.values).toString());
      router.push(`/sign-in?next=${encodeURIComponent(now.values.item ? `/report?item=${encodeURIComponent(now.values.item)}` : "/report")}`);
    } else if (now.ok && kind === "report") sessionStorage.removeItem(DRAFT);
    return now;
  }, {});
  const saved = useSyncExternalStore(none, () => (kind === "report" ? sessionStorage.getItem(DRAFT) : null), () => null);
  const draft: Record<string, string> | undefined = saved ? Object.fromEntries(new URLSearchParams(saved)) : undefined;
  const { t } = useI18n();
  const r = t.request;
  const marks = { required: r.required, optional: r.optional };
  // Another item's report link was opened since: that draft is not for this page.
  const v = state.values ?? (draft && (!item || draft.item === item) ? draft : undefined);

  if (state.ok)
    return (
      <div role="status" className="space-y-2 rounded-card bg-surface px-5 py-4">
        <p className="text-[15px] font-semibold">{state.updated ? r.updated : done}</p>
        {state.ticket && <p className="text-muted">{rich(fmt(r.ticket, { id: state.ticket }), state.ticket)}</p>}
        {kind === "report" && <p className="text-muted">{r.responseTime}</p>}
      </div>
    );

  return (
    <form key={saved} action={action} noValidate className="space-y-5">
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
                <label key={id} className="flex cursor-pointer items-center gap-2.5 rounded-field bg-surface px-3 py-2.5 text-[14px] hover:bg-line has-[:checked]:bg-line has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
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

      {kind === "report" ? (
        // The account's own address: the server takes it from the session, never from the form.
        email && (
          <div className="space-y-1.5 text-[13px]">
            <p className="font-medium">{r.email}</p>
            <p className="break-words text-[15px]">{email}</p>
            <p className="text-[12px] text-muted">{r.emailHint}</p>
          </div>
        )
      ) : (
        <Field label={r.email} required marks={marks} hint={r.emailHint} error={state.errors?.email}>
          {(p) => <input {...p} name="email" type="email" required autoComplete="email" defaultValue={v?.email ?? email} className={inputCls} />}
        </Field>
      )}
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
      <button disabled={pending} className="press btn btn-lg btn-main">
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

// Suggests real items as you type (same search as the catalog); the server still checks the name exists.
function ItemInput({ defaultValue, placeholder, ...p }: { id: string; defaultValue?: string; placeholder: string }) {
  const [q, setQ] = useState(defaultValue ?? "");
  const [opts, setOpts] = useState<{ name: string; title: string }[]>([]);
  useEffect(() => {
    // An item page fills the name in: nothing to suggest, and crawlers open that link hundreds of times an hour.
    if (q.trim().length < 2 || q === defaultValue) return;
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      loadServers({ type: "all", all: true, q: q.trim() }, 0)
        .then((d) => !ctl.signal.aborted && setOpts(d.rows.slice(0, 8)))
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [q, defaultValue]);
  return (
    <>
      <input {...p} name="item" list={`${p.id}-list`} value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoComplete="off" className={inputCls} />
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
