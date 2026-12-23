import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { getAccountsDb, getDb } from "@/db/client";
import { apiKeys, items, session as sessionsTable } from "@/db/schema";
import { makerPrefix } from "@/lib/maker";
import { getAuth, getSession } from "@/lib/auth";
import { fmt } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { GoogleMark, SignInLink, SignOutButton } from "@/app/auth-buttons";
import { LanguageSelect } from "@/app/i18n";
import { Avatar } from "@/app/profile-menu";
import { Split } from "@/app/split";
import { ThemePicker } from "@/app/theme";
import { act, Row } from "./row";
import { DefaultTool, DeleteAccount, EditRow, NameForm, NewsRow, PasswordForm, PictureRow, SessionsRow } from "./settings-forms";
import { Icon } from "@/app/material-icon";
import { RemoveWatch } from "@/app/watch-button";
import { getItems } from "@/lib/catalog";
import { picturesOpen } from "@/lib/picture-rules";
import { watchEnabled, watchedServers } from "@/app/watch-actions";

export async function generateMetadata() {
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.settings, robots: { index: false } };
}

type T = Awaited<ReturnType<typeof getT>>;

// A group of settings: its name, then one line for each.
function Group({ id, title, desc, children }: { id: string; title: string; desc?: string; children: ReactNode }) {
  return (
    <section id={id} className="fade-in">
      <h2 className="text-[22px] font-semibold tracking-[-0.025em]">{title}</h2>
      {desc && <p className="mt-1 text-[14px] text-muted">{desc}</p>}
      <ul className="mt-3 divide-y divide-line">{children}</ul>
    </section>
  );
}

export default async function SettingsPage() {
  const t = await getT();
  return (
    <Suspense fallback={<Frame t={t}><div className="h-96" /></Frame>}>
      <Body t={t} />
    </Suspense>
  );
}

// Whose settings these are stays on the left, the settings are on the right.
function Frame({ t, side, children }: { t: T; side?: ReactNode; children: ReactNode }) {
  return (
    <Split
      side={
        <div className="space-y-7 sm:space-y-9">
          <h1 className="page-title">{t.settings.h1}</h1>
          {side}
        </div>
      }
    >
      <div className="space-y-14 lg:pt-1.5">{children}</div>
    </Split>
  );
}

function Preferences({ t }: { t: T }) {
  return (
    <Group id="preferences" title={t.settings.nav.preferences} desc={t.settings.preferencesDesc}>
      <Row label={t.settings.language} hint={t.settings.languageHint} action={<LanguageSelect plain className="-mr-3 -my-1.5 text-[15px] !text-fg" />} />
      <Row label={t.settings.theme} hint={t.settings.themeHint} action={<ThemePicker plain />} />
      <Row label={t.settings.tool} hint={t.settings.toolHint} action={<DefaultTool />} />
    </Group>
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
    <Icon name="mail" size={18} />
  );

async function Body({ t }: { t: T }) {
  const session = await getSession();
  if (!session)
    return (
      <Frame
        t={t}
        side={
          <div className="space-y-5">
            <p className="text-pretty text-[15px] leading-relaxed text-muted">{t.settings.signInPrompt}</p>
            <SignInLink next="/account" label={t.nav.signIn} className="press btn btn-pill btn-main" />
          </div>
        }
      >
        <Preferences t={t} />
      </Frame>
    );

  const u = session.user;
  const auth = await getAuth();
  const h = await headers();
  const db = await getAccountsDb();
  const login = (u as { githubLogin?: string | null }).githubLogin ?? null;
  const prefix = makerPrefix(login);
  const [accounts, sessionCount, keyCount, mine, watched] = await Promise.all([
    auth.api.listUserAccounts({ headers: h }),
    // Not auth.api.listSessions: it refuses a sign-in older than a day, which broke this whole page.
    db.$count(sessionsTable, and(eq(sessionsTable.userId, u.id), gt(sessionsTable.expiresAt, new Date()))),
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
    watchEnabled().then(async (on) => {
      if (!on) return null;
      const list = await watchedServers();
      const found = await getItems(list.map((w) => w.name));
      return list.map((w) => ({ ...w, title: found.get(w.name)?.title ?? w.name }));
    }),
  ]);
  const hasPassword = accounts.some((a) => a.providerId === "credential");
  const provider = (id: string) => t.settings.providers[id] ?? id;

  return (
    <Frame
      t={t}
      side={
        <div className="flex items-center gap-5 lg:block lg:space-y-6">
          <Avatar name={u.name || u.email} image={u.image} size={96} />
          <div className="min-w-0 space-y-3">
            <div>
              <p className="truncate text-[24px] font-semibold leading-tight tracking-[-0.03em]">{u.name || t.reviews.anonymous}</p>
              <p className="mt-1 truncate text-[14px] text-muted">{u.email}</p>
            </div>
            <SignOutButton className={act} />
          </div>
        </div>
      }
    >
      <Group id="profile" title={t.settings.nav.profile}>
        <PictureRow image={u.image} open={picturesOpen()} />
        <EditRow label={t.settings.displayName} value={u.name || t.reviews.anonymous} hint={t.settings.displayNameHint}>
          <NameForm name={u.name} />
        </EditRow>
        <Row label={t.settings.email} hint={t.settings.emailHint}>
          <p className="break-all">{u.email}</p>
        </Row>
        <NewsRow on={!!(u as { marketingOptIn?: boolean | null }).marketingOptIn} />
        {mine.length > 0 && (
          <Row label={t.settings.myServers} hint={t.settings.myServersHint}>
            <ul className="space-y-1 pb-1">
              {mine.map((m) => (
                <li key={m.name}>
                  <Link href={`/servers/${m.name}`} className="block truncate hover:underline">
                    {m.title} <span className="font-mono text-[13px] text-muted">{m.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Row>
        )}
        {watched && (
          <Row label={t.watch.settings} hint={watched.length ? t.watch.settingsHint : t.watch.empty}>
            {watched.length > 0 && (
              <ul className="space-y-1 pb-1">
                {watched.map((w) => (
                  <li key={w.name} className="flex min-w-0 items-baseline justify-between gap-4">
                    <Link href={`/servers/${w.name}`} className="truncate hover:underline">
                      {w.title} {w.version && <span className="text-[13px] text-muted">{w.version}</span>} <span className="font-mono text-[13px] text-muted max-sm:hidden">{w.name}</span>
                    </Link>
                    <RemoveWatch name={w.name} />
                  </li>
                ))}
              </ul>
            )}
          </Row>
        )}
      </Group>

      <Group id="security" title={t.settings.nav.security}>
        <Row label={t.settings.methods}>
          <ul className="space-y-2">
            {accounts.map((a) => (
              <li key={a.id} className="flex min-w-0 items-center gap-2.5">
                <ProviderIcon id={a.providerId} />
                <span className="truncate">
                  {provider(a.providerId)}
                  {a.providerId === "github" && login && <span className="ml-2 text-muted">{login}</span>}
                </span>
              </li>
            ))}
          </ul>
        </Row>
        {hasPassword ? (
          <EditRow label={t.settings.password} value="••••••••••" hint={t.settings.passwordHint}>
            <PasswordForm />
          </EditRow>
        ) : (
          <Row label={t.settings.password} hint={fmt(t.settings.noPassword, { providers: accounts.map((a) => provider(a.providerId)).join(", ") })} />
        )}
        <SessionsRow count={sessionCount} />
        <Row label={t.settings.nav.keys} hint={t.settings.keysDesc} action={<Link href="/account/keys" className={act}>{t.settings.manageKeys}</Link>}>
          {fmt(t.settings.keysActive, { n: keyCount })}
        </Row>
      </Group>

      <Preferences t={t} />

      <ul id="danger" className="border-t border-line">
        <EditRow label={t.settings.nav.danger} hint={t.settings.dangerDesc} open={t.settings.deleteButton} danger>
          <DeleteAccount email={u.email} hasPassword={hasPassword} />
        </EditRow>
      </ul>
    </Frame>
  );
}
