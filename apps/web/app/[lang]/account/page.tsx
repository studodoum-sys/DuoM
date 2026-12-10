import { and, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { getAccountsDb } from "@/db/client";
import { apiKeys } from "@/db/schema";
import { getAuth, getSession } from "@/lib/auth";
import { fmt } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { CLIENT_TARGETS } from "@/lib/item-install";
import { GoogleMark, SignInLink, SignOutButton } from "@/app/auth-buttons";
import { LanguageSelect } from "@/app/i18n";
import { Avatar } from "@/app/profile-menu";
import { ThemePicker } from "@/app/theme";
import { DocsToc } from "../docs/toc";
import { DefaultTool, DeleteAccount, NameForm, OtherSessions, PasswordForm } from "./settings-forms";

export async function generateMetadata() {
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.settings, robots: { index: false } };
}

type T = Awaited<ReturnType<typeof getT>>;
const TOOLS = Object.entries(CLIENT_TARGETS).map(([id, t]) => [id, t.label] as [string, string]);
const pill = "press inline-flex h-10 items-center rounded-full border border-line px-5 text-[14px] hover:bg-surface";

// A settings group: title and one line on top, then rows.
function Card({ id, title, desc, danger, children }: { id: string; title: string; desc?: string; danger?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={`fade-in scroll-mt-16 rounded-card border lg:scroll-mt-6 ${danger ? "border-sev-high/40" : "border-line"}`}>
      <header className="space-y-1 px-6 pt-5">
        <h2 className={`text-[17px] font-semibold ${danger ? "text-sev-high" : ""}`}>{title}</h2>
        {desc && <p className="text-[13px] text-muted">{desc}</p>}
      </header>
      <div className="divide-y divide-line px-6 pb-1">{children}</div>
    </section>
  );
}

// One setting: what it is on the left, the control on the right (stacked on narrow screens).
function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 py-5 sm:grid-cols-[200px_1fr] sm:gap-8">
      <div>
        <p className="text-[14px] font-medium">{label}</p>
        {hint && <p className="mt-0.5 text-[12px] leading-5 text-muted">{hint}</p>}
      </div>
      <div className="min-w-0 max-w-md">{children}</div>
    </div>
  );
}

export default async function SettingsPage() {
  const t = await getT();
  return (
    <div className="mx-auto grid max-w-[880px] gap-10 pt-4 lg:grid-cols-[200px_1fr]">
      <h1 className="text-2xl font-semibold lg:col-span-2">{t.settings.h1}</h1>
      <Suspense fallback={<div className="h-96 rounded-card border border-line lg:col-start-2" />}>
        <Body t={t} />
      </Suspense>
    </div>
  );
}

function Preferences({ t }: { t: T }) {
  return (
    <Card id="preferences" title={t.settings.nav.preferences} desc={t.settings.preferencesDesc}>
      <Row label={t.settings.language} hint={t.settings.languageHint}>
        <LanguageSelect className="h-10 w-full max-w-xs rounded-lg px-3 text-[14px]" />
      </Row>
      <Row label={t.settings.theme} hint={t.settings.themeHint}>
        <ThemePicker className="max-w-xs" />
      </Row>
      <Row label={t.settings.tool} hint={t.settings.toolHint}>
        <DefaultTool tools={TOOLS} />
      </Row>
    </Card>
  );
}

const ProviderIcon = ({ id }: { id: string }) =>
  id === "google" ? (
    <GoogleMark />
  ) : id === "github" ? (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.34.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );

async function Body({ t }: { t: T }) {
  const session = await getSession();
  if (!session)
    return (
      <>
        <div className="lg:sticky lg:top-6 lg:self-start">
          <DocsToc items={[["preferences", t.settings.nav.preferences]]} />
        </div>
        <div className="space-y-6">
          <section className="rounded-card border border-line p-6">
            <p className="mb-4 text-muted">{t.settings.signInPrompt}</p>
            <SignInLink next="/account" label={t.nav.signIn} className="press inline-flex h-10 items-center rounded-full bg-fg px-5 font-medium text-bg hover:bg-fg/90" />
          </section>
          <Preferences t={t} />
        </div>
      </>
    );

  const u = session.user;
  const auth = await getAuth();
  const h = await headers();
  const db = await getAccountsDb();
  const [accounts, sessions, keyCount] = await Promise.all([
    auth.api.listUserAccounts({ headers: h }),
    auth.api.listSessions({ headers: h }),
    db.$count(apiKeys, and(eq(apiKeys.userId, u.id), isNull(apiKeys.revokedAt))),
  ]);
  const hasPassword = accounts.some((a) => a.providerId === "credential");
  const provider = (id: string) => t.settings.providers[id] ?? id;
  const toc: [string, string][] = (["profile", "security", "keys", "preferences", "danger"] as const).map((id) => [id, t.settings.nav[id]]);

  return (
    <>
      <div className="lg:sticky lg:top-6 lg:self-start">
        <DocsToc items={toc} />
      </div>
      <div className="min-w-0 space-y-6">
        <Card id="profile" title={t.settings.nav.profile} desc={t.settings.profileDesc}>
          <div className="flex items-center gap-4 py-5">
            <Avatar name={u.name || u.email} image={u.image} size={56} />
            <div className="min-w-0">
              <p className="truncate text-[16px] font-semibold">{u.name || u.email}</p>
              <p className="truncate text-muted">{u.email}</p>
            </div>
          </div>
          <Row label={t.settings.displayName} hint={t.settings.displayNameHint}>
            <NameForm name={u.name} />
          </Row>
          <Row label={t.settings.email} hint={t.settings.emailHint}>
            <p className="flex h-10 items-center rounded-lg border border-line bg-surface/50 px-3 text-[14px] text-muted">{u.email}</p>
          </Row>
        </Card>

        <Card id="security" title={t.settings.nav.security} desc={t.settings.securityDesc}>
          <Row label={t.settings.methods}>
            <ul className="space-y-2">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5">
                  <ProviderIcon id={a.providerId} />
                  <span className="flex-1 text-[14px]">{provider(a.providerId)}</span>
                  <span className="rounded-full bg-surface px-2 text-[11px] leading-5 text-muted">{t.settings.connected}</span>
                </li>
              ))}
            </ul>
          </Row>
          <Row label={t.settings.password} hint={hasPassword ? t.settings.passwordHint : undefined}>
            {hasPassword ? <PasswordForm /> : <p className="text-muted">{fmt(t.settings.noPassword, { providers: accounts.map((a) => provider(a.providerId)).join(", ") })}</p>}
          </Row>
          <Row label={t.settings.sessions}>
            <div className="space-y-3">
              <OtherSessions count={sessions.length} />
              <SignOutButton className="press h-10 rounded-full border border-line px-5 text-[14px] text-sev-high hover:bg-sev-high/10" />
            </div>
          </Row>
        </Card>

        <Card id="keys" title={t.settings.nav.keys} desc={t.settings.keysDesc}>
          <div className="flex flex-wrap items-center justify-between gap-3 py-5">
            <p>{fmt(t.settings.keysActive, { n: keyCount })}</p>
            <Link href="/account/keys" className={pill}>
              {t.settings.manageKeys} →
            </Link>
          </div>
        </Card>

        <Preferences t={t} />

        <Card id="danger" title={t.settings.nav.danger} desc={t.settings.dangerDesc} danger>
          <div className="py-5">
            <DeleteAccount email={u.email} hasPassword={hasPassword} />
          </div>
        </Card>
      </div>
    </>
  );
}
