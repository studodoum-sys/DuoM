"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { shapeProblem } from "@/lib/email-shape";
import { TurnstileBox } from "./turnstile";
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

// A request that throws (offline, blocked) or never answers must not leave a button on "One moment…" for good:
// after 20 s, or on any throw, `fail` runs (it clears busy and shows "try again").
async function guarded(run: () => Promise<unknown>, fail: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([run(), new Promise((_, no) => (timer = setTimeout(() => no(new Error("timeout")), 20_000)))]);
  } catch {
    fail();
  } finally {
    clearTimeout(timer);
  }
}

const input = "h-11 w-full rounded-xl border border-line bg-bg px-4 text-[15px] text-fg placeholder:text-muted focus:border-fg/60 focus:outline-none";
const primary = "press h-11 w-full rounded-full bg-fg text-[15px] font-medium text-bg hover:bg-fg/90 disabled:opacity-50";
const secondary = "press h-11 w-full rounded-full border border-line text-[15px] hover:bg-surface disabled:opacity-50";

// Sign-in (/sign-in) and sign-up (/sign-up), one column: the email first, then the next step. Sign-in asks for the
// password; sign-up asks for a password, the consents and Cloudflare's human check, then the 6-digit code mailed to the
// address (with mail set up, an unconfirmed email account can't sign in), then goes on to the API keys page. What was
// typed stays when anything fails or the user goes back; leaving the page starts it over.
type Step = "email" | "password" | "code";

function strength(p: string) {
  if (p.length < 10) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length;
  return p.length >= 14 && kinds >= 3 ? 3 : kinds >= 2 ? 2 : 1;
}

function Eye({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {!open && <path d="M4 4l16 16" />}
    </svg>
  );
}

const field = "h-11 w-full rounded-lg border border-line bg-bg px-3.5 text-[15px] text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none aria-[invalid=true]:border-sev-high";
const go = "press h-11 w-full rounded-lg bg-accent text-[15px] font-medium text-on-accent hover:opacity-90 disabled:opacity-50";
const tile = "press flex h-[88px] flex-col items-center justify-center gap-2 rounded-lg border border-line text-[15px] hover:bg-surface disabled:opacity-50";

export function SignInForm({ github, google, mail, next, kind, turnstile }: { github: boolean; google: boolean; mail: boolean; next: string; kind: "in" | "up"; turnstile?: string }) {
  const router = useRouter();
  const { t, lang } = useI18n();
  const s = t.signIn;
  const up = kind === "up";
  const [human, setHuman] = useState("");
  const [again, setAgain] = useState(0);
  const [step, setStep] = useState<Step>("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState<React.ReactNode>("");
  const [passwordError, setPasswordError] = useState("");
  const [note, setNote] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [agree, setAgree] = useState({ terms: false, privacy: false, age: false, marketing: false });
  const [code, setCode] = useState("");
  const to = safeNext(next);
  const q = next !== "/" ? `?next=${encodeURIComponent(next)}` : "";
  const required = agree.terms && agree.privacy && agree.age;
  const all = required && agree.marketing;
  const level = strength(password);
  const addr = email.trim();

  // Back to the page they came for; a new account lands on the home page, where the first-visit tour starts.
  const finish = () => (router.push(to), router.refresh());
  // Next keeps a visited page's state for back and forward: start over whenever this form is shown again.
  useEffect(
    () => () => {
      setStep("email");
      setCode("");
      setError("");
      setPassword("");
    },
    [],
  );
  const sendCode = () => authClient.emailOtp.sendVerificationOtp({ email: addr, type: "email-verification" });
  const emailMsg = (p: string | null | undefined) => (p === "format" ? s.emailFormat : p === "mailbox" ? s.emailMailbox : p === "domain" ? s.emailDomain : "");

  function toPassword(e: React.FormEvent) {
    e.preventDefault();
    const p = shapeProblem(addr);
    const msg = up ? emailMsg(p) : p === "format" ? s.emailFormat : "";
    setEmailError(msg);
    if (!msg) setStep("password");
  }

  const failed = () => (setBusy(false), setError(s.tryLater));
  // Back from Google/GitHub's page restores this page as it was left (bfcache), with busy still set.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    addEventListener("pageshow", back);
    return () => removeEventListener("pageshow", back);
  }, []);
  const submit = (e: React.FormEvent) => (e.preventDefault(), guarded(send, failed));
  const check = (otp: string) => guarded(() => checkCode(otp), failed);

  async function send() {
    setError("");
    if (up && password.length < 10) return setPasswordError(s.passwordShort);
    if (up && !required) return setError(s.needAgree);
    if (up && turnstile && !human) return setError(s.humanWait);
    setBusy(true);
    const res = up
      ? await authClient.signUp.email({ email: addr, password, name: addr.split("@")[0], marketingOptIn: agree.marketing, fetchOptions: { headers: { "x-captcha-response": human } } } as Parameters<typeof authClient.signUp.email>[0])
      : await authClient.signIn.email({ email: addr, password });
    if (res.error) {
      setBusy(false);
      if (up) setAgain((n) => n + 1); // a Turnstile token works once
      const c = res.error.code ?? "";
      if (c.startsWith("EMAIL_")) return setStep("email"), setEmailError(emailMsg(c.slice(6).toLowerCase()));
      if (c.startsWith("USER_ALREADY_EXISTS"))
        return (
          setStep("email"),
          setEmailError(
            <>
              {s.emailExists}{" "}
              <Link href={`/sign-in${q}`} className="underline">
                {s.signIn}
              </Link>
            </>,
          )
        );
      // An email account that never confirmed its address: send a new code and ask for it.
      if (!up && res.error.status === 403 && mail) {
        await sendCode();
        setNote(fmt(s.notVerified, { email: addr }));
        return setStep("code");
      }
      return setError(res.error.status === 429 ? s.tryLater : up ? s.signUpFailed : s.failed);
    }
    if (up && mail) {
      const sent = await sendCode();
      setBusy(false);
      if (sent.error) return setError(s.tryLater);
      setNote(fmt(s.codeSent, { email: addr }));
      return setStep("code");
    }
    setBusy(false);
    finish();
  }

  async function checkCode(otp: string) {
    setBusy(true);
    setError("");
    const res = await authClient.emailOtp.verifyEmail({ email: addr, otp });
    if (res.error) {
      setBusy(false);
      setCode("");
      return setError(res.error.status === 429 ? s.tryLater : s.badCode);
    }
    // Usually signed in by the confirmation itself; signing in again covers servers set up without it.
    if (!(await authClient.getSession()).data) await authClient.signIn.email({ email: addr, password });
    setBusy(false);
    finish();
  }

  const alert = error && (
    <p role="alert" className="text-[13px] text-sev-high">
      {error}
    </p>
  );
  const head = (title: string, sub: string) => (
    <div className="space-y-1 text-center">
      <h1 className="text-[24px] font-semibold leading-tight">{title}</h1>
      <p className="text-[22px] font-semibold leading-tight text-muted">{sub}</p>
    </div>
  );
  // The address in use, with a way back to change it.
  const chosen = (
    <p className="flex items-center justify-between rounded-lg bg-surface px-3.5 py-2.5 text-[14px]">
      <span className="truncate">{addr}</span>
      <button type="button" className="ml-3 shrink-0 text-muted underline hover:text-fg" onClick={() => (setStep("email"), setError(""))}>
        {s.change}
      </button>
    </p>
  );

  if (step === "code")
    return (
      <div className="space-y-6">
        {head(s.verifyH, s.verifySub)}
        <p className="text-center text-[14px] text-muted">{note}</p>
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
          aria-label={s.codeLabel}
          aria-invalid={!!error}
          className={`${field} h-14 text-center font-mono text-[26px] tracking-[0.6em]`}
        />
        {alert}
        <p className="flex justify-between text-[13px] text-muted" aria-live="polite">
          <button className="underline hover:text-fg" disabled={busy} onClick={async () => (setError(""), setNote((await sendCode()).error ? s.tryLater : `${s.resent} ${fmt(s.codeSent, { email: addr })}`))}>
            {busy ? s.oneMoment : s.resend}
          </button>
          <button className="underline hover:text-fg" onClick={() => (setStep("email"), setCode(""), setError(""))}>
            {s.otherEmail}
          </button>
        </p>
      </div>
    );

  return (
    <div className="space-y-8">
      {head(s.tagline, up ? s.upSub : s.inSub)}
      {step === "email" ? (
        <form onSubmit={toPassword} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-[13px] text-muted">
              {s.email}
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              autoFocus
              placeholder={s.emailPlaceholder}
              value={email}
              onChange={(e) => (setEmail(e.target.value), setEmailError(""))}
              aria-invalid={!!emailError}
              aria-describedby="auth-email-msg"
              className={field}
            />
            <p id="auth-email-msg" className={`text-[13px] ${emailError ? "text-sev-high" : "text-muted"}`} role={emailError ? "alert" : undefined}>
              {emailError}
            </p>
          </div>
          <button className={go} disabled={!addr}>
            {s.continue}
          </button>
        </form>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {chosen}
          <div className="space-y-1.5">
            <label htmlFor="auth-pw" className="block text-[13px] text-muted">
              {s.password}
            </label>
            <div className="relative">
              <input
                id="auth-pw"
                type={show ? "text" : "password"}
                autoFocus
                value={password}
                onChange={(e) => (setPassword(e.target.value), setPasswordError(""))}
                autoComplete={up ? "new-password" : "current-password"}
                aria-invalid={!!passwordError}
                aria-describedby="auth-pw-msg"
                className={`${field} pr-12`}
              />
              <button type="button" className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted hover:text-fg" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? s.hide : s.show}>
                <Eye open={show} />
              </button>
            </div>
            <div id="auth-pw-msg" className="space-y-1.5">
              {passwordError && (
                <p role="alert" className="text-[13px] text-sev-high">
                  {passwordError}
                </p>
              )}
              {up && (
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
                  {[
                    [password.length >= 10, s.rule10],
                    [/[A-Za-z]/.test(password) && /[\d\W_]/.test(password), s.ruleMix],
                  ].map(([ok, label]) => (
                    <li key={String(label)} className={ok ? "text-fg" : "text-muted"}>
                      {ok ? "✓" : "○"} {label}
                    </li>
                  ))}
                  {password && <li className="ml-auto text-muted">{s.strength[level]}</li>}
                </ul>
              )}
            </div>
          </div>
          {!up && mail && (
            <p className="-mt-2 text-right text-[13px]">
              <Link href="/forgot-password" className="text-muted underline hover:text-fg">
                {s.forgot}
              </Link>
            </p>
          )}
          {up && (
            <fieldset className="space-y-2 rounded-lg border border-line p-3.5 text-[13px]">
              <label className="flex items-center gap-2.5 border-b border-line pb-2.5 font-medium">
                <input type="checkbox" className="size-4 accent-[var(--color-accent)]" checked={all} onChange={(e) => setAgree({ terms: e.target.checked, privacy: e.target.checked, age: e.target.checked, marketing: e.target.checked })} />
                {s.agreeAll}
              </label>
              {(["terms", "privacy", "age", "marketing"] as const).map((k) => (
                <label key={k} className="flex items-start gap-2.5">
                  <input type="checkbox" className="mt-0.5 size-4 accent-[var(--color-accent)]" checked={agree[k]} onChange={(e) => setAgree({ ...agree, [k]: e.target.checked })} />
                  <span className="flex-1">
                    <span className={k === "marketing" ? "text-muted" : "font-medium"}>[{k === "marketing" ? s.tagOptional : s.tagRequired}]</span> {{ terms: s.agreeTerms, privacy: s.agreePrivacy, age: s.agreeAge, marketing: s.agreeMarketing }[k]}
                  </span>
                  {(k === "terms" || k === "privacy") && (
                    <Link href={k === "terms" ? "/terms" : "/privacy"} target="_blank" className="shrink-0 text-muted underline hover:text-fg">
                      {s.view}
                    </Link>
                  )}
                </label>
              ))}
            </fieldset>
          )}
          {up && turnstile && <TurnstileBox siteKey={turnstile} lang={lang} onToken={setHuman} reset={again} />}
          {alert}
          <button className={go} disabled={busy || (up && (!required || (!!turnstile && !human)))}>
            {busy ? s.oneMoment : up ? s.create : s.signIn}
          </button>
        </form>
      )}
      {(google || github) && (
        <div className="space-y-6">
          <div className="flex items-center gap-4 text-[14px] text-muted">
            <span className="h-px flex-1 bg-line" /> {s.orWith} <span className="h-px flex-1 bg-line" />
          </div>
          <div className={`grid gap-3 ${google && github ? "grid-cols-2" : "grid-cols-1"}`}>
            {google && (
              <button className={tile} disabled={busy} onClick={() => (setBusy(true), guarded(async () => (await authClient.signIn.social({ provider: "google", callbackURL: to })).error && failed(), failed))}>
                <GoogleMark />
                Google
              </button>
            )}
            {github && (
              <button className={tile} disabled={busy} onClick={() => (setBusy(true), guarded(async () => (await authClient.signIn.social({ provider: "github", callbackURL: to })).error && failed(), failed))}>
                <GitHubMark />
                GitHub
              </button>
            )}
          </div>
        </div>
      )}
      <p className="text-center text-[15px] text-muted">
        {up ? s.haveAccount : s.newHere}{" "}
        <Link href={`${up ? "/sign-in" : "/sign-up"}${q}`} className="text-fg underline">
          {up ? s.signIn : s.signUpLink}
        </Link>
      </p>
    </div>
  );
}

// Google's "G" mark, as Google's sign-in branding guidelines ask for on its button.
export function GoogleMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden>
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
    <svg width="22" height="22" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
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

  const check = (otp: string) => guarded(() => checkCode(otp), () => (setBusy(false), setError(t.signIn.tryLater)));
  async function checkCode(otp: string) {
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

  const failed = () => (setBusy(false), setError(t.signIn.tryLater));
  const request = (e: React.FormEvent<HTMLFormElement>) => (e.preventDefault(), guarded(() => requestCode(e.currentTarget), failed));
  const reset = (e: React.FormEvent<HTMLFormElement>) => (e.preventDefault(), guarded(() => savePassword(e.currentTarget), failed));

  async function requestCode(form: HTMLFormElement) {
    const to = String(new FormData(form).get("email"));
    setBusy(true);
    setError("");
    const res = await authClient.emailOtp.requestPasswordReset({ email: to });
    setBusy(false);
    if (res.error) return setError(t.signIn.tryLater);
    setEmail(to);
  }
  async function savePassword(form: HTMLFormElement) {
    const f = new FormData(form);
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
