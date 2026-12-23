"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Field } from "@/app/field";
import { Icon } from "@/app/material-icon";
import { useI18n } from "@/app/i18n";
import { setClient, useClient } from "@/app/client-pref";
import { authClient } from "@/lib/auth-client";
import { CLIENTS } from "@/lib/install-config";
import { fmt } from "@/lib/i18n/config";
import { act, Row } from "./row";

const input = "h-10 w-full rounded-field border border-line bg-bg px-3 text-[14px] text-fg placeholder:text-muted focus:border-fg/50 focus:outline-none disabled:opacity-60";
// Filled for the form's own action (faint until there is something to save).
const button = "press btn btn-main";

// A form's busy flag and the line under it ("Saved." or the error).
function useSubmit() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (fn: () => Promise<{ error?: { message?: string; code?: string } | null }>, ok: string) => {
    setBusy(true);
    setMsg(null);
    const res = await fn();
    setBusy(false);
    setMsg(res.error ? { ok: false, text: res.error.code === "INVALID_PASSWORD" ? t.settings.wrongPassword : (res.error.message ?? t.common.failed) } : { ok: true, text: ok });
    return !res.error;
  };
  const line = msg && (
    <p role={msg.ok ? "status" : "alert"} className={`fade-in flex items-center gap-1.5 text-[13px] ${msg.ok ? "text-muted" : "text-sev-high"}`}>
      {msg.ok && <Icon name="check" size={15} className="pop text-fg" />}
      {msg.text}
    </p>
  );
  return { busy, run, line };
}

// A line whose form opens under it, so the page shows what is set, not empty fields.
export function EditRow({ label, value, hint, open: openLabel, danger = false, children }: { label: string; value?: string; hint?: string; open?: string; danger?: boolean; children: ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const form = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) form.current?.querySelector("input")?.focus();
  }, [open]);
  return (
    <Row
      label={label}
      hint={hint}
      action={
        <button aria-expanded={open} aria-label={`${label}: ${open ? t.common.cancel : (openLabel ?? t.signIn.change)}`} onClick={() => setOpen(!open)} className={`${act} ${danger && !open ? "text-sev-high" : ""}`}>
          {open ? t.common.cancel : (openLabel ?? t.signIn.change)}
        </button>
      }
      below={open && <div ref={form} className="max-w-md pt-5">{children}</div>}
    >
      {value && <p className="truncate">{value}</p>}
    </Row>
  );
}

export function NameForm({ name }: { name: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const { busy, run, line } = useSubmit();
  const [value, setValue] = useState(name);
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => authClient.updateUser({ name: value.trim() }), t.common.saved)) router.refresh();
      }}
    >
      <div className="flex gap-2">
        <input aria-label={t.settings.displayName} placeholder={t.reviews.anonymous} maxLength={60} value={value} onChange={(e) => setValue(e.target.value)} className={input} />
        <button disabled={busy || value.trim() === name} className={button}>
          {t.common.save}
        </button>
      </div>
      {line}
    </form>
  );
}

// Product news by email: saved the moment it is switched.
export function NewsRow({ on }: { on: boolean }) {
  const { t } = useI18n();
  const { busy, run, line } = useSubmit();
  const [value, setValue] = useState(on);
  return (
    <Row
      label={t.settings.news}
      hint={t.settings.newsHint}
      below={line && <div className="pt-2">{line}</div>}
      action={
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={t.settings.news}
        disabled={busy}
        onClick={async () => {
          const next = !value;
          setValue(next);
          if (!(await run(() => authClient.updateUser({ marketingOptIn: next } as Parameters<typeof authClient.updateUser>[0]), next ? t.settings.newsOn : t.settings.newsOff))) setValue(!next);
        }}
        className={`press flex h-7 w-12 items-center rounded-full p-1 ${value ? "bg-accent" : "bg-line"}`}
      >
        <span aria-hidden className={`h-5 w-5 rounded-full transition-transform ${value ? "translate-x-5 bg-on-accent" : "bg-fg"}`} />
      </button>
      }
    />
  );
}

export function PasswordForm() {
  const { t } = useI18n();
  const { busy, run, line } = useSubmit();
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const ok = await run(
          () => authClient.changePassword({ currentPassword: String(f.get("current")), newPassword: String(f.get("next")), revokeOtherSessions: true }),
          t.settings.passwordChanged,
        );
        if (ok) form.reset();
      }}
    >
      <Field label={t.settings.current} required marks={{ required: t.request.required, optional: t.request.optional }}>
        {(p) => <input {...p} name="current" type="password" required autoComplete="current-password" className={input} />}
      </Field>
      <Field label={t.settings.newPassword} required marks={{ required: t.request.required, optional: t.request.optional }}>
        {(p) => <input {...p} name="next" type="password" required minLength={10} autoComplete="new-password" className={input} />}
      </Field>
      <button disabled={busy} className={button}>
        {t.settings.changePassword}
      </button>
      {line}
    </form>
  );
}

// The tool install panels open on: the same choice as the one in the panels themselves.
export function DefaultTool() {
  const { t } = useI18n();
  return (
    <select aria-label={t.settings.tool} value={useClient()} onChange={(e) => setClient(e.target.value)} className="-mr-3 -my-1.5 h-9 rounded-btn bg-bg px-3 text-[15px] transition-colors hover:bg-surface">
      {CLIENTS.map((c) => (
        <option key={c.id} value={c.id}>
          {c.label}
        </option>
      ))}
    </select>
  );
}

export function SessionsRow({ count }: { count: number }) {
  const router = useRouter();
  const { t } = useI18n();
  const { busy, run, line } = useSubmit();
  return (
    <Row
      label={t.settings.sessions}
      below={line && <div className="pt-2">{line}</div>}
      action={
        count > 1 && (
          <button
            disabled={busy}
            className={act}
            onClick={async () => {
              if (await run(() => authClient.revokeOtherSessions(), t.settings.othersOut)) router.refresh();
            }}
          >
            {t.settings.signOutOthers}
          </button>
        )
      }
    >
      <p className="text-pretty">{count > 1 ? fmt(t.settings.sessionsMany, { n: count }) : t.settings.sessionsOne}</p>
    </Row>
  );
}

// Deleting removes the account, its sessions and its API keys. Typed confirmation, and the password when there is one.
export function DeleteAccount({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const router = useRouter();
  const { t } = useI18n();
  const [typed, setTyped] = useState("");
  const { busy, run, line } = useSubmit();
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const password = hasPassword ? String(new FormData(e.currentTarget).get("password")) : undefined;
        if (await run(() => authClient.deleteUser({ password }), t.settings.deleted)) {
          router.push("/");
          router.refresh();
        }
      }}
    >
      <p className="text-[13px]">{fmt(t.settings.deleteConfirm, { email })}</p>
      <input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label={t.settings.typeEmail} placeholder={email} className={input} />
      {hasPassword && <input name="password" type="password" required autoComplete="current-password" placeholder={t.signIn.password} className={input} />}
      <button disabled={busy || typed.trim().toLowerCase() !== email.toLowerCase()} className="press btn bg-sev-high text-bg">
        {t.settings.deleteFinal}
      </button>
      {!hasPassword && <p className="text-[12px] text-muted">{t.settings.reauth}</p>}
      {line}
    </form>
  );
}
