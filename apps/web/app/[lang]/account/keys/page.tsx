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
import { Split } from "@/app/split";
import { KeysWorkspace, RevokeButton } from "./create-form";

export async function generateMetadata() {
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.apiKeys, robots: { index: false } };
}

export default async function KeysPage() {
  const t = await getT();
  return (
    <Split
      side={
        <div className="space-y-4">
          <h1 className="page-title">{t.keys.h1}</h1>
          <p className="text-pretty text-[15px] leading-relaxed text-muted">{t.keys.intro}</p>
        </div>
      }
    >
      <Suspense fallback={<div className="h-64" />}>
        <Keys />
      </Suspense>
      <section className="mt-16 max-w-xl space-y-4">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{t.keys.addsTitle}</h2>
        {t.keys.adds.map((line) => (
          <p key={line} className="text-pretty text-[15px] leading-relaxed text-muted">
            {line}
          </p>
        ))}
      </section>
    </Split>
  );
}

async function Keys() {
  const [session, t, lang] = await Promise.all([getSession(), getT(), getLang()]);
  if (!session)
    return (
      <div className="space-y-5 lg:pt-2">
        <p className="text-[18px] font-medium">{t.keys.signInPrompt}</p>
        <SignInLink next="/account/keys" label={t.nav.signIn} className="press btn btn-main" />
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
        <p className="py-6 text-[14px] text-muted">{t.keys.none}</p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[14px]" suppressHydrationWarning>
            <thead className="border-b border-line text-[13px] text-muted">
              <tr>
                {[t.keys.name, t.keys.status, t.keys.secretKey, t.keys.created, t.keys.expires, t.keys.lastUsed].map((h) => (
                  <th key={h} scope="col" className="py-3 pr-4 font-normal">
                    {h}
                  </th>
                ))}
                <th scope="col" className="w-10 py-3">
                  <span className="sr-only">{t.keys.revoke}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {keys.map((k) => (
                <tr key={k.id} className={k.expired ? "text-muted" : ""}>
                  <td className="py-3 pr-4 font-medium">{k.name}</td>
                  <td className="py-3 pr-4">{k.expired ? t.keys.expired : t.keys.active}</td>
                  <td className="py-3 pr-4 font-mono text-[13px] text-muted">{k.prefix}…</td>
                  <td className="py-3 pr-4">{day(k.createdAt)}</td>
                  <td className="py-3 pr-4">{k.expiresAt ? day(k.expiresAt) : t.keys.noExpiry}</td>
                  <td className="py-3 pr-4">{k.lastUsedAt ? ago(k.lastUsedAt, lang) : t.common.never}</td>
                  <td className="py-3">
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
