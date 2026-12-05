"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { safeNext } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { Field } from "./field";
import { useI18n } from "./i18n";

export function SignInLink({ className, label = "Sign in", next }: { className?: string; label?: string; next?: string }) {
  return (
    <Link href={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"} className={className}>
      {label}
    </Link>
  );
}

const input = "h-11 w-full rounded-xl border border-line bg-bg px-4 text-[15px] text-fg placeholder:text-muted focus:border-fg/60 focus:outline-none";
const primary = "press h-11 w-full rounded-full bg-fg text-[15px] font-medium text-bg hover:bg-fg/90 disabled:opacity-50";
const secondary = "press h-11 w-full rounded-full border border-line text-[15px] hover:bg-surface disabled:opacity-50";

export function SignInForm({ github, google, mail, next }: { github: boolean; google: boolean; mail: boolean; next: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const to = safeNext(next);
  const marks = { required: t.request.required, optional: t.request.optional };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    setBusy(true);
    setError("");
    const res =
      mode === "in"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name: String(f.get("name") || email.split("@")[0]) });
    setBusy(false);
    if (res.error) return setError(res.error.status === 429 ? t.signIn.tryLater : mode === "in" ? t.signIn.failed : t.signIn.signUpFailed);
    router.push(to);
    router.refresh();
  }


  return (
    <div className="space-y-5">
      {(google || github) && (
        <>
          {google && (
            <button
              className={`${secondary} flex items-center justify-center gap-2.5`}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await authClient.signIn.social({ provider: "google", callbackURL: to });
              }}
            >
              <GoogleMark />
              {t.signIn.google}
            </button>
          )}
          {github && (
            <button
              className={`${secondary} flex items-center justify-center gap-2.5`}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await authClient.signIn.social({ provider: "github", callbackURL: to });
              }}
            >
              <GitHubMark />
              {t.signIn.github}
            </button>
          )}
          <div className="flex items-center gap-3 text-[13px] text-muted">
            <span className="h-px flex-1 bg-line" /> {t.signIn.orEmail} <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}
      <form onSubmit={submit} className="space-y-4">
        {mode === "up" && (
          <Field label={t.signIn.nameLabel} marks={marks}>
            {(p) => <input {...p} name="name" autoComplete="name" className={input} />}
          </Field>
        )}
        <Field label={t.signIn.email} required marks={marks}>
          {(p) => <input {...p} name="email" type="email" required autoComplete="email" className={input} />}
        </Field>
        <Field label={t.signIn.password} required marks={marks} hint={mode === "up" ? t.signIn.passwordRule : undefined}>
          {(p) => <input {...p} name="password" type="password" required minLength={10} autoComplete={mode === "up" ? "new-password" : "current-password"} className={input} />}
        </Field>
        {mode === "in" && mail && (
          <p className="-mt-2 text-right text-[13px]">
            <Link href="/forgot-password" className="text-muted underline hover:text-fg">
              {t.signIn.forgot}
            </Link>
          </p>
        )}
        {error && (
          <p role="alert" className="text-[13px] text-sev-high">
            {error}
          </p>
        )}
        <button className={primary} disabled={busy}>
          {busy ? t.signIn.oneMoment : mode === "in" ? t.signIn.signIn : t.signIn.create}
        </button>
      </form>
      <p className="text-center text-[13px] text-muted">
        {mode === "in" ? t.signIn.newHere : t.signIn.haveAccount}{" "}
        <button className="text-fg underline" onClick={() => (setMode(mode === "in" ? "up" : "in"), setError(""))}>
          {mode === "in" ? t.signIn.createLink : t.signIn.signIn}
        </button>
      </p>
    </div>
  );
}

// Google's "G" mark, as Google's sign-in branding guidelines ask for on its button.
export function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

// GitHub's mark, drawn in the text colour so it works in both themes.
function GitHubMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <button
      className={className}
      onClick={async () => {
        await authClient.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      {t.menu.signOut}
    </button>
  );
}

// Checking a signed-in user's email address (asked for before the first API key): the code is sent as soon as this
// shows, and six digits check themselves; no buttons. A code sent in the last 9 minutes is not sent again on reload,
// since a new one would replace it.
export function VerifyEmail({ email }: { email: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const sentKey = `duom.code.${email}`;

  async function send(force: boolean) {
    const at = Number(sessionStorage.getItem(sentKey) || 0);
    if (!force && Date.now() - at < 9 * 60_000) return;
    sessionStorage.setItem(sentKey, String(Date.now()));
    const res = await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
    if (res.error) {
      sessionStorage.removeItem(sentKey);
      setError(t.signIn.tryLater);
    } else if (force) setNote(t.signIn.resent);
  }
  // Once on mount; state changes only after the request returns, so nothing cascades.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  useEffect(() => void send(false), []);

  async function check(otp: string) {
    setBusy(true);
    setError("");
    const res = await authClient.emailOtp.verifyEmail({ email, otp });
    if (res.error) {
      setBusy(false);
      setCode("");
      return setError(res.error.status === 429 ? t.signIn.tryLater : t.signIn.badCode);
    }
    sessionStorage.removeItem(sentKey);
    router.refresh();
  }

  return (
    <div className="space-y-3 rounded-card border border-line p-5">
      <h2 className="text-[16px] font-semibold">{t.keys.verifyTitle}</h2>
      <p className="text-[14px] text-muted">
        {t.keys.verifyBody} {fmt(t.signIn.codeSent, { email })}
      </p>
      <label className="block max-w-[260px] space-y-1.5">
        <span className="text-[13px] font-medium">{t.signIn.codeLabel}</span>
        <input
          value={code}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "").slice(0, 6);
            setCode(v);
            setError("");
            if (v.length === 6) check(v);
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          disabled={busy}
          aria-invalid={!!error}
          aria-describedby="code-msg"
          className={`${input} text-center font-mono text-[22px] tracking-[0.5em] aria-[invalid=true]:border-sev-high`}
        />
      </label>
      <p id="code-msg" className="min-h-[20px] text-[13px]" aria-live="polite">
        {busy ? (
          <span className="text-muted">{t.signIn.oneMoment}</span>
        ) : error ? (
          <span role="alert" className="text-sev-high">
            {error}
          </span>
        ) : (
          <span className="text-muted">
            {note && <span className="mr-2">{note}</span>}
            <button className="underline hover:text-fg" onClick={() => send(true)}>
              {t.signIn.resend}
            </button>
          </span>
        )}
      </p>
    </div>
  );
}

const codeInput = `${input} text-center text-[22px] tracking-[0.5em] font-mono`;

// "Forgot password?": email → code → new password. Always says the code is on its way, so the page never tells
// whether an address has an account.
export function ForgotForm() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const marks = { required: t.request.required, optional: t.request.optional };

  async function request(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const to = String(new FormData(e.currentTarget).get("email"));
    setBusy(true);
    setError("");
    const res = await authClient.emailOtp.requestPasswordReset({ email: to });
    setBusy(false);
    if (res.error) return setError(t.signIn.tryLater);
    setEmail(to);
  }
  async function reset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) return setError(t.signIn.mismatch);
    setBusy(true);
    setError("");
    const res = await authClient.emailOtp.resetPassword({ email, otp: String(f.get("code")).replace(/\D/g, ""), password });
    setBusy(false);
    if (res.error) return setError(res.error.status === 429 ? t.signIn.tryLater : t.signIn.badCode);
    setDone(true);
  }

  const alert = error && (
    <p role="alert" className="text-[13px] text-sev-high">
      {error}
    </p>
  );
  if (done)
    return (
      <p className="rounded-xl border border-line p-4 text-[14px]">
        {t.signIn.resetDone}{" "}
        <Link href="/sign-in" className="underline">
          {t.signIn.signIn}
        </Link>
      </p>
    );
  if (!email)
    return (
      <form onSubmit={request} className="space-y-4">
        <Field label={t.signIn.email} required marks={marks}>
          {(p) => <input {...p} name="email" type="email" required autoComplete="email" className={input} />}
        </Field>
        {alert}
        <button className={primary} disabled={busy}>
          {busy ? t.signIn.oneMoment : t.signIn.sendLink}
        </button>
      </form>
    );
  return (
    <form onSubmit={reset} className="space-y-4">
      <p className="text-[14px]">{fmt(t.signIn.linkSent, { email })}</p>
      <Field label={t.signIn.codeLabel} required marks={marks}>
        {(p) => <input {...p} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus className={codeInput} />}
      </Field>
      <Field label={t.signIn.newPassword} required marks={marks} hint={t.signIn.passwordRule}>
        {(p) => <input {...p} name="password" type="password" required minLength={10} autoComplete="new-password" className={input} />}
      </Field>
      <Field label={t.signIn.confirmPassword} required marks={marks}>
        {(p) => <input {...p} name="confirm" type="password" required minLength={10} autoComplete="new-password" className={input} />}
      </Field>
      {alert}
      <button className={primary} disabled={busy}>
        {busy ? t.signIn.oneMoment : t.signIn.savePassword}
      </button>
    </form>
  );
}
