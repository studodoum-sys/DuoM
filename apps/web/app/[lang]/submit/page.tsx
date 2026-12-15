import { and, desc, eq, sql } from "drizzle-orm";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { removeMcp } from "@/app/submit-actions";
import { getDb } from "@/db/client";
import { items } from "@/db/schema";
import { getSession, githubConfigured } from "@/lib/auth";
import { listServers } from "@/lib/catalog";
import { parseParams } from "@/lib/catalog-params";
import { fmt, langAlternates } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { getLang, getT } from "@/lib/i18n/server";
import { makerPrefix } from "@/lib/maker";
import { spreadOwners } from "@/lib/spread-owners";
import { listRepos } from "@/lib/submit";
import { inLang } from "@/lib/translate-page";
import { GitHubButton, Heading, InList, SubmitFlow } from "./submit-form";

export async function generateMetadata() {
  return { title: (await getT()).submit.h1, alternates: langAlternates("/submit", await getLang()) };
}

export default function SubmitPage({ searchParams }: PageProps<"/[lang]/submit">) {
  return (
    <div className="pt-10 sm:pt-20">
      <Suspense fallback={<div className="h-[640px]" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

// The newest servers: where a server added now really shows up (the New order).
async function neighbors(lang: string, prefix: string | null) {
  const { rows } = await listServers(parseParams({ type: "mcp", sort: "new" }), 0);
  const others = spreadOwners(rows.filter((r) => r.icon && !(prefix && r.name.toLowerCase().startsWith(prefix)))).slice(0, 5);
  return inLang(others, lang, false);
}

const tap = "flex min-h-11 items-center px-3 text-muted hover:text-fg"; // a finger-sized text button

// GitHub is asked about once a minute per person, not on every view.
async function repos(login: string) {
  "use cache";
  cacheLife("minutes");
  return listRepos(login);
}

async function Body({ searchParams }: { searchParams: PageProps<"/[lang]/submit">["searchParams"] }) {
  const [t, lang, session, { repo }] = await Promise.all([getT(), getLang(), getSession(), searchParams]);
  const s = t.submit;
  const login = session?.user.githubLogin ?? "";
  const prefix = makerPrefix(login);
  const rules = (
    <details className="mx-auto mt-14 max-w-[640px] text-[14px] leading-6 text-muted">
      <summary className="cursor-pointer text-center hover:text-fg">{s.rulesTitle}</summary>
      <ul className="mt-5 space-y-3">
        {s.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
        <li>
          <Link href="/makers" className="text-fg underline underline-offset-2">
            {s.makersLink}
          </Link>
        </li>
      </ul>
    </details>
  );
  if (!session || !prefix)
    return (
      <>
        <Heading title={s.h1} sub={session ? s.connect : s.lead} />
        <InList around={await neighbors(lang, prefix)}>
          <div className="flex h-full flex-col items-center justify-center gap-4 rounded-card bg-surface px-5 py-8 text-center">
            <p className="text-[15px] font-medium">{s.spot}</p>
            {githubConfigured() && <GitHubButton link={!!session} />}
            {!session && (
              <Link href="/sign-in?next=/submit" className="text-[14px] text-muted underline underline-offset-4 hover:text-fg">
                {s.otherSignIn}
              </Link>
            )}
          </div>
        </InList>
        {!session && (
          <p className="mx-auto mt-2 max-w-[420px] text-center text-[12.5px] leading-5 text-muted">
            {rich(t.signIn.agree, {
              terms: (
                <Link href="/terms" className="underline">
                  {t.signIn.terms}
                </Link>
              ),
              privacy: (
                <Link href="/privacy" className="underline">
                  {t.signIn.privacy}
                </Link>
              ),
            })}
          </p>
        )}
        {rules}
      </>
    );

  const db = await getDb();
  const [list, known] = await Promise.all([
    repos(login),
    db
      .select({ name: items.name, title: items.title, repo: items.repoUrl, hidden: items.hiddenAt, source: items.source, status: items.status })
      .from(items)
      .where(and(eq(items.type, "mcp"), sql`lower(${items.name}) like ${prefix + "%"}`))
      .orderBy(desc(items.firstSeenAt)),
  ]);
  const mine = known.filter((k) => k.source === "user");
  const added = new Set(mine.map((m) => m.name.slice(prefix.length).toLowerCase())); // shown in their own list below
  const start = typeof repo === "string" ? repo : "";
  const below = (
    <>
      {mine.length > 0 && (
        <section className="mx-auto mt-14 max-w-[640px]">
          <h2 className="pb-1 text-[15px] font-semibold">{fmt(s.mine, { n: mine.length })}</h2>
          <ul className="divide-y divide-line">
            {mine.map((m) => (
              <li key={m.name} className="flex items-center gap-1 py-1 text-[14px]">
                {m.hidden && m.status !== "pending" ? (
                  <span className="min-w-0 flex-1 truncate text-muted">
                    {m.title} ({s.hidden})
                  </span>
                ) : (
                  <>
                    {m.hidden ? (
                      <span className="min-w-0 flex-1 truncate text-muted">
                        {m.title} ({s.waiting})
                      </span>
                    ) : (
                      <Link href={`/servers/${m.name}`} className="min-w-0 flex-1 truncate font-medium hover:underline">
                        {m.title}
                      </Link>
                    )}
                    <Link href={`/submit?repo=${encodeURIComponent(m.repo ?? "")}`} className={tap}>
                      {s.edit}
                    </Link>
                    <details className="relative">
                      <summary className={`${tap} cursor-pointer list-none`}>{s.remove}</summary>
                      <form action={removeMcp} className="absolute right-0 top-11 z-10 w-60 space-y-3 rounded-card border border-line bg-bg p-4 shadow-xl shadow-black/20">
                        <input type="hidden" name="name" value={m.name} />
                        <p className="text-[13px] leading-5">{s.removeAsk}</p>
                        <button className="press rounded-lg bg-sev-high/10 px-3 py-1.5 text-[13px] text-sev-high hover:bg-sev-high/20">{s.remove}</button>
                      </form>
                    </details>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {rules}
    </>
  );
  const listed = Object.fromEntries(known.filter((k) => !k.hidden).map((k) => [k.name.slice(prefix.length).toLowerCase(), k.name]));
  return <SubmitFlow key={start} login={login} start={start} repos={list && list.filter((r) => !added.has(r.name.toLowerCase()))} listed={listed} below={below} />;
}
