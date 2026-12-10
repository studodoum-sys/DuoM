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
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.apiKeys, robots: { index: false } };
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
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const list = (
    <section className="space-y-3">
      {keys.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-8 text-center text-muted">{t.keys.none}</p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line">
          <table className="w-full min-w-[760px] text-left text-[14px]" suppressHydrationWarning>
            <thead className="border-b border-line text-[13px] text-muted">
              <tr>
                {[t.keys.name, t.keys.status, t.keys.secretKey, t.keys.created, t.keys.expires, t.keys.lastUsed].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-normal">
                    {h}
                  </th>
                ))}
                <th scope="col" className="w-12 px-2 py-3">
                  <span className="sr-only">{t.keys.revoke}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {keys.map((k) => (
                <tr key={k.id} className="hover:bg-surface/60">
                  <td className="px-4 py-3 font-medium">{k.name}</td>
                  <td className="px-4 py-3">
                    {k.expired ? (
                      <span className="rounded-md bg-sev-medium/15 px-2 py-0.5 text-[12px] font-medium text-sev-medium">{t.keys.expired}</span>
                    ) : (
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[12px] font-medium text-emerald-500">{t.keys.active}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[13px] text-muted">{k.prefix}…</td>
                  <td className="px-4 py-3">{day(k.createdAt)}</td>
                  <td className="px-4 py-3">{k.expiresAt ? day(k.expiresAt) : t.keys.noExpiry}</td>
                  <td className="px-4 py-3">{k.lastUsedAt ? ago(k.lastUsedAt, lang) : t.common.never}</td>
                  <td className="px-2 py-3">
                    <form action={revokeKeyAction}>
                      <input type="hidden" name="id" value={k.id} />
                      <RevokeButton name={k.name} />
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-[12px] text-muted">
        {fmt(t.keys.ofMax, { n: keys.length })} · {t.keys.leaked}
      </p>
    </section>
  );
  // An unchecked email address never gets a key. Checking needs mail: without it, say so instead of skipping the check.
  if (!session.user.emailVerified)
    return (
      <div className="space-y-6">
        {mailConfigured() ? <VerifyEmail email={session.user.email} /> : <p className="text-[14px] text-muted">{t.keys.verifyUnavailable}</p>}
        <KeysWorkspace site={SITE} list={list} canCreate={false} />
      </div>
    );
  return <KeysWorkspace site={SITE} list={list} canCreate />;
}
