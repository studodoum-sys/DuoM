import { connection } from "next/server";
import { Suspense } from "react";
import { SEV } from "@/app/advisory-links";
import Link from "@/app/lang-link";
import { ServerIcon } from "@/app/server-card";
import { Split } from "@/app/split";
import { watchedServers, watchEnabled } from "@/app/watch-actions";
import { WatchToggle } from "@/app/watch-button";
import { getSession } from "@/lib/auth";
import { isBot } from "@/lib/bot";
import { type CardRow, fixedServers, itemPath } from "@/lib/catalog";
import type { FixedRow } from "@/lib/fixed";
import { num } from "@/lib/format";
import { fmt, langAlternates } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { shortTitle } from "@/lib/watch";

export async function generateMetadata() {
  const [{ fixed: f }, lang] = await Promise.all([getT(), getLang()]);
  return { title: f.title, description: f.description, alternates: langAlternates("/fixed", lang) };
}

export default async function FixedPage() {
  const { fixed: f, common } = await getT();
  return (
    <Split
      side={
        <div className="space-y-4 text-pretty text-[15px] leading-relaxed text-muted">
          <h1 className="page-title text-fg">{f.h1}</h1>
          <p>{f.lead}</p>
          <Suspense>
            <NotInOsv />
          </Suspense>
          <Link href="/check" className="press btn btn-main mt-2">
            {f.check}
          </Link>
        </div>
      }
    >
      <Suspense fallback={<p className="min-h-[60vh] text-muted">{common.loading}</p>}>
        <Lists />
      </Suspense>
    </Split>
  );
}

async function NotInOsv() {
  await connection(); // the list changes four times a day
  const [found, { fixed: f }, lang] = await Promise.all([fixedServers(), getT(), getLang()]);
  const n = found?.week.filter((r) => r.notInOsv).length;
  return n ? <p>{fmt(f.notInOsv, { n: num(n, lang) })}</p> : null;
}

async function Lists() {
  await connection();
  const [found, { fixed: f, signals }, lang, enabled, bot, session] = await Promise.all([fixedServers(), getT(), getLang(), watchEnabled(), isBot(), getSession()]);
  if (!found) return <p className="text-muted">{f.failed}</p>;
  const { week, before, cards } = found;
  const mail = enabled && !bot;
  // A server with two packages has two rows and one button: it is watched as a whole.
  const first = new Set([...Map.groupBy([...week, ...before], (r) => r.name).values()].map(([r]) => r.key));
  const watching = new Set(mail && session ? (await watchedServers([...week, ...before].map((r) => r.name))).map((w) => w.name) : []);
  const day = new Intl.DateTimeFormat(lang, { month: "long", day: "numeric" });
  const list = (rows: FixedRow[]) => (
    <ul className="divide-y divide-line">
      {rows.map((r) => {
        const card: CardRow | undefined = cards.get(r.name);
        if (!card) return null;
        const title = shortTitle(card.title);
        return (
          <li key={r.key} className="flex gap-4 py-5">
            <ServerIcon icon={card.icon} name={card.name} title={title} size={40} />
            <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-6">
              <div className="min-w-0 flex-1">
                <h3 className="wrap-anywhere text-[16px] font-semibold leading-snug">
                  <Link href={itemPath(card.name, "mcp")} className="hover:underline">
                    {title}
                  </Link>
                </h3>
                <p className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] leading-6 text-muted">
                  <span className="wrap-anywhere font-mono text-[12px]">{r.pkg}</span>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:decoration-fg">
                    {r.severity && (
                      <span className={`mr-1.5 ${SEV[r.severity]}`} role="img" aria-label={signals.severity[r.severity]}>
                        ▲
                      </span>
                    )}
                    {fmt(r.n > 1 ? f.many : f.one, { date: day.format(new Date(r.at)), n: r.n })}
                  </a>
                </p>
              </div>
              <div className="mt-2 flex items-center justify-between gap-4 sm:mt-0">
                <p className="wrap-anywhere text-[14px] font-medium tabular-nums sm:text-[15px]">{fmt(f.to, { v: r.to })}</p>
                {mail && first.has(r.key) && <WatchToggle name={r.name} watching={watching.has(r.name)} signedIn={!!session} row={title} />}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
  return (
    <>
      {week.length ? list(week) : <p className="text-muted">{f.none}</p>}
      {before.length > 0 && (
        <details className="mt-10">
          <summary className="w-fit cursor-pointer text-[15px] text-muted hover:text-fg">{fmt(f.before, { n: num(before.length, lang) })}</summary>
          <div className="mt-3">{list(before)}</div>
        </details>
      )}
    </>
  );
}
