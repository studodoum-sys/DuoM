import Link from "@/app/lang-link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Official } from "@/app/official";
import { ServerIcon, SignalBadge } from "@/app/server-card";
import { Split } from "@/app/split";
import { itemPath, startCards } from "@/lib/catalog";
import { langAlternates } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { OG_IMAGE } from "@/lib/site";
import { GOALS, GOOGLE_HELP, offered, START } from "@/lib/start";

export async function generateMetadata() {
  const lang = await getLang();
  const { title, description } = START[lang];
  return { title, description, alternates: langAlternates("/start", lang), openGraph: { title, description, images: [OG_IMAGE] } };
}

export default async function StartPage() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const c = START[lang];
  return (
    <Split
      side={
        <div className="space-y-4 text-pretty text-[14px] leading-6 text-muted">
          <h1 className="page-title text-balance text-fg">{c.h1}</h1>
          <p className="text-[15px] leading-relaxed">{c.lead}</p>
          <p className="text-[15px] leading-relaxed text-fg">{c.first}</p>
          <nav aria-label={c.h1} className="flex flex-wrap gap-2 py-2">
            {GOALS.map((g) => (
              <a key={g.id} href={`#${g.id}`} className="press chip">
                {g.title[lang]}
              </a>
            ))}
          </nav>
          <ul className="hidden list-disc space-y-1.5 pl-5 lg:block">
            {c.rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      }
    >
      <Suspense fallback={<p className="min-h-[60vh] text-muted">{t.common.loading}</p>}>
        <Goals />
      </Suspense>
      <p className="mt-14 text-pretty text-[15px] leading-relaxed text-muted">
        {c.google}{" "}
        <a href={GOOGLE_HELP} target="_blank" rel="noopener noreferrer" className="text-fg underline underline-offset-2">
          {c.googleLink}
        </a>
      </p>
      <ul className="mt-10 list-disc space-y-1.5 pl-5 text-[14px] leading-6 text-muted lg:hidden">
        {c.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </Split>
  );
}

async function Goals() {
  await connection(); // DB rows hold Date objects: render at request time
  const [cards, t, lang] = await Promise.all([startCards(), getT(), getLang()]);
  return offered(cards).map((g) => (
    <section key={g.id} id={g.id} className="mt-14 scroll-mt-32 first:mt-0">
      <h2 className="text-[20px] font-semibold tracking-[-0.01em]">{g.title[lang]}</h2>
      <ul className="mt-3 divide-y divide-line">
        {g.picks.map(({ name, why, needs, card }) => (
          <li key={name} className="relative flex gap-4 py-5">
            <ServerIcon icon={card.icon} name={name} title={card.title} size={44} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="flex flex-wrap items-center gap-x-2 text-[16px] font-semibold leading-snug">
                  <Link href={itemPath(name, "mcp")} className="after:absolute after:inset-0 hover:underline">
                    {card.title}
                  </Link>
                  {card.featured && <Official t={t} className="text-[13px]" />}
                </h3>
                <span className="text-[13px]">
                  <SignalBadge count={card.signalCount} level={card.signalLevel} kinds={card.kinds} codeRead={card.codeRead} />
                </span>
              </div>
              <p className="mt-1 text-pretty text-[15px] leading-relaxed">{why[lang]}</p>
              <p className="mt-1.5 text-pretty text-[13px] text-muted">
                {START[lang].needs}: {needs[lang]}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  ));
}
