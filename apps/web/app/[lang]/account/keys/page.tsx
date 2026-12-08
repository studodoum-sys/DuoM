import { SITE } from "@/lib/site";
import { and, desc, eq, getTableColumns, isNull, sql } from "drizzle-orm";
import { Suspense } from "react";
import { getAccountsDb } from "@/db/client";
import { apiKeys } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { ago } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { mailConfigured } from "@/lib/mail";
import { SignInLink, VerifyEmail } from "@/app/auth-buttons";
import { revokeKeyAction } from "./actions";
import { KeysWorkspace, RevokeButton } from "./create-form";

export async function generateMetadata() {
  return { title: (await getT()).meta.apiKeys };
}

export default async function KeysPage() {
  const t = await getT();
  return (
    <div className="space-y-8 pt-4">
      <header className="max-w-2xl space-y-3">
        <h1 className="text-2xl font-semibold">{t.keys.h1}</h1>
        <p className="text-muted">{t.keys.intro}</p>
      </header>
      <Suspense fallback={<div className="h-64 rounded-card border border-line" />}>
        <Keys />
      </Suspense>
    </div>
  );
}

async function Keys() {
  const [session, t, lang] = await Promise.all([getSession(), getT(), getLang()]);
  if (!session)
    return (
      <div className="rounded-card border border-line p-6">
        <p className="mb-4 text-muted">{t.keys.signInPrompt}</p>
        <SignInLink next="/account/keys" label={t.nav.signIn} className="press inline-flex h-10 items-center rounded-full bg-accent px-5 font-semibold text-on-accent hover:opacity-90" />
      </div>
    );
  const db = await getAccountsDb();
  const keys = await db
    .select({ ...getTableColumns(apiKeys), expired: sql<boolean>`coalesce(${apiKeys.expiresAt} < now(), false)` })
    .from(apiKeys)
    .where(and(eq(apiKeys.userId, session.user.id), isNull(apiKeys.revokedAt)))
    .orderBy(desc(apiKeys.createdAt));
  const list = (
      <section className="space-y-3">
        <h2 className="text-[16px] font-semibold">
          {t.keys.yourKeys} <span className="font-normal text-muted">{fmt(t.keys.ofMax, { n: keys.length })}</span>
        </h2>
        {keys.length === 0 ? (
          <p className="rounded-card border border-dashed border-line p-6 text-center text-muted">{t.keys.none}</p>
        ) : (
          <ul className="divide-y divide-line rounded-card border border-line">
            {keys.map((k) => {
              return (
                <li key={k.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-medium">
                      {k.name}
                      {k.expired && <span className="rounded-full border border-sev-medium/40 px-2 text-[11px] font-normal text-sev-medium">{t.keys.expired}</span>}
                    </p>
                    <p className="font-mono text-[12px] text-muted">{k.prefix}…</p>
                  </div>
                  <dl className="flex gap-5 text-[12px] text-muted" suppressHydrationWarning>
                    <div>
                      <dt>{t.keys.created}</dt>
                      <dd className="text-fg">{ago(k.createdAt, lang)}</dd>
                    </div>
                    <div>
                      <dt>{t.keys.lastUsed}</dt>
                      <dd className="text-fg">{k.lastUsedAt ? ago(k.lastUsedAt, lang) : t.common.never}</dd>
                    </div>
                    <div>
                      <dt>{t.keys.expires}</dt>
                      <dd className="text-fg">{k.expiresAt ? k.expiresAt.toISOString().slice(0, 10) : t.keys.noExpiry}</dd>
                    </div>
                  </dl>
                  <form action={revokeKeyAction}>
                    <input type="hidden" name="id" value={k.id} />
                    <RevokeButton name={k.name} />
                  </form>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-[12px] text-muted">{t.keys.leaked}</p>
      </section>
  );
  // An unchecked email address never gets a key. Checking needs mail: without it, say so instead of skipping the check.
  if (!session.user.emailVerified)
    return (
      <div className="space-y-6">
        {mailConfigured() ? <VerifyEmail email={session.user.email} /> : <p className="text-[14px] text-muted">{t.keys.verifyUnavailable}</p>}
        {list}
      </div>
    );
  return <KeysWorkspace site={SITE} list={list} />;
}
