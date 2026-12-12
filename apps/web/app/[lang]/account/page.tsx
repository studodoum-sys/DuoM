import { and, desc, eq, isNull, sql } from "drizzle-orm";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { getAccountsDb, getDb } from "@/db/client";
import { apiKeys, items } from "@/db/schema";
import { makerPrefix } from "@/lib/maker";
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
// Secondary action: the surface tone, no outline (AGENTS.md, Borders).
const soft = "press inline-flex h-10 items-center rounded-lg bg-surface px-4 text-[14px] transition-colors hover:bg-line";

// A settings group: a heading over one hairline, then rows held apart by space alone (no box around it).
function Card({ id, title, desc, danger, children }: { id: string; title: string; desc?: string; danger?: boolean; children: ReactNode }) {
  return (
    <section id={id} className="fade-in scroll-mt-16 lg:scroll-mt-6">
      <header className="space-y-1 border-b border-line pb-4">
        <h2 className={`text-[17px] font-semibold ${danger ? "text-sev-high" : ""}`}>{title}</h2>
        {desc && <p className="text-[13px] text-muted">{desc}</p>}
      </header>
      <div className="pt-1">{children}</div>
    </section>
  );
}

// One setting: what it is on the left, the control on the right (stacked on narrow screens).
function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 py-4 sm:grid-cols-[200px_1fr] sm:gap-8">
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
    <div className="mx-auto grid max-w-[880px] grid-cols-[minmax(0,1fr)] gap-10 pt-4 lg:grid-cols-[200px_minmax(0,1fr)]">
      <h1 className="text-2xl font-semibold lg:col-span-2">{t.settings.h1}</h1>
      <Suspense fallback={<div className="h-96 lg:col-start-2" />}>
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
        <div className="space-y-12">
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-surface px-5 py-4">
            <p className="text-muted">{t.settings.signInPrompt}</p>
            <SignInLink next="/account" label={t.nav.signIn} className="press inline-flex h-10 items-center rounded-lg bg-accent px-4 text-[14px] font-medium text-on-accent hover:opacity-90" />
          </section>
          <Preferences t={t} />
        </div>
      </>
    );

  const u = session.user;
  const auth = await getAuth();
  const h = await headers();
  const db = await getAccountsDb();
  const login = (u as { githubLogin?: string | null }).githubLogin ?? null;
  const prefix = makerPrefix(login);
  const [accounts, sessions, keyCount, mine] = await Promise.all([
    auth.api.listUserAccounts({ headers: h }),
    auth.api.listSessions({ headers: h }),
    db.$count(apiKeys, and(eq(apiKeys.userId, u.id), isNull(apiKeys.revokedAt))),
    // The servers this GitHub account published (lib/maker.ts): where its maker mark and answers live.
    prefix
      ? getDb().then((c) =>
          c
            .select({ name: items.name, title: items.title })
            .from(items)
            .where(and(sql`lower(${items.name}) like ${prefix + "%"}`, isNull(items.hiddenAt)))
            .orderBy(desc(items.popularity))
            .limit(10),
        )
      : [],
  ]);
  const hasPassword = accounts.some((a) => a.providerId === "credential");
  const provider = (id: string) => t.settings.providers[id] ?? id;
  const toc: [string, string][] = (["profile", "security", "keys", "preferences", "danger"] as const).map((id) => [id, t.settings.nav[id]]);

  return (
    <>
      <div className="lg:sticky lg:top-6 lg:self-start">
        <DocsToc items={toc} />
      </div>
      <div className="min-w-0 space-y-12">
        <Card id="profile" title={t.settings.nav.profile} desc={t.settings.profileDesc}>
          <Row label={t.settings.displayName} hint={t.settings.displayNameHint}>
            <div className="flex items-start gap-3">
              <Avatar name={u.name || u.email} image={u.image} size={40} />
              <div className="min-w-0 flex-1">
                <NameForm name={u.name} />
              </div>
            </div>
          </Row>
          <Row label={t.settings.email} hint={t.settings.emailHint}>
            <p className="break-all py-2 text-[14px]">{u.email}</p>
          </Row>
          {mine.length > 0 && (
            <Row label={t.settings.myServers} hint={t.settings.myServersHint}>
              <ul className="space-y-1.5 py-2 text-[14px]">
                {mine.map((m) => (
                  <li key={m.name} className="min-w-0">
                    <Link href={`/servers/${m.name}`} className="block truncate hover:underline">
                      {m.title} <span className="font-mono text-[12px] text-muted">{m.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Row>
          )}
        </Card>

        <Card id="security" title={t.settings.nav.security} desc={t.settings.securityDesc}>
          <Row label={t.settings.methods}>
            <ul className="space-y-3 py-2">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 text-[14px]">
                  <ProviderIcon id={a.providerId} />
                  <span className="min-w-0 flex-1 truncate">
                    {provider(a.providerId)}
                    {a.providerId === "github" && login && <span className="ml-2 text-muted">{login}</span>}
                  </span>
                  <span className="text-[13px] text-muted">{t.settings.connected}</span>
                </li>
              ))}
            </ul>
          </Row>
          <Row label={t.settings.password} hint={hasPassword ? t.settings.passwordHint : undefined}>
            {hasPassword ? <PasswordForm /> : <p className="py-2 text-muted">{fmt(t.settings.noPassword, { providers: accounts.map((a) => provider(a.providerId)).join(", ") })}</p>}
          </Row>
          <Row label={t.settings.sessions}>
            <div className="space-y-3">
              <OtherSessions count={sessions.length} />
              <SignOutButton className={soft} />
            </div>
          </Row>
        </Card>

        <Card id="keys" title={t.settings.nav.keys} desc={t.settings.keysDesc}>
          <div className="flex flex-wrap items-center justify-between gap-3 py-4">
            <p>{fmt(t.settings.keysActive, { n: keyCount })}</p>
            <Link href="/account/keys" className={soft}>
              {t.settings.manageKeys} →
            </Link>
          </div>
        </Card>

        <Preferences t={t} />

        <Card id="danger" title={t.settings.nav.danger} desc={t.settings.dangerDesc} danger>
          <div className="py-4">
            <DeleteAccount email={u.email} hasPassword={hasPassword} />
          </div>
        </Card>
      </div>
    </>
  );
}
