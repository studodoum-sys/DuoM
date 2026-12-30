import Link from "@/app/lang-link";
import { connection } from "next/server";
import { type ReactNode, Suspense } from "react";
import { itemPath, startCards } from "@/lib/catalog";
import { getLang, getT } from "@/lib/i18n/server";
import { type Goal, offered } from "@/lib/start";
import { Official } from "./official";
import { ServerIcon, SignalBadge } from "./server-card";
import { Split } from "./split";

type Copy = { h1: string; lead: string; first: string; rules: string[]; needs: string };

// /start and /skills: one or two picks for each thing a person wants to do. What else the page explains comes below the picks.
export async function PicksPage({ type, goals, copy: c, children }: { type: "mcp" | "skill"; goals: Goal[]; copy: Copy; children: ReactNode }) {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  return (
    <Split
      side={
        <div className="space-y-4 text-pretty text-[14px] leading-6 text-muted">
          <h1 className="page-title text-balance text-fg">{c.h1}</h1>
          <p className="text-[15px] leading-relaxed">{c.lead}</p>
          <p className="text-[15px] leading-relaxed text-fg">{c.first}</p>
          <nav aria-label={c.h1} className="flex flex-wrap gap-2 py-2">
            {goals.map((g) => (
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
        <Goals type={type} goals={goals} needs={c.needs} />
      </Suspense>
      {children}
      <ul className="mt-10 list-disc space-y-1.5 pl-5 text-[14px] leading-6 text-muted lg:hidden">
        {c.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </Split>
  );
}

export function PickRow({ card, why, needs, t }: { card: Awaited<ReturnType<typeof startCards>>[number]; why: string; needs?: string; t: Awaited<ReturnType<typeof getT>> }) {
  return (
    <li className="relative flex gap-4 py-5">
      <ServerIcon icon={card.icon} name={card.name} title={card.title} size={44} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h3 className="flex flex-wrap items-center gap-x-2 text-[16px] font-semibold leading-snug">
            <Link href={itemPath(card.name, card.type)} className="after:absolute after:inset-0 hover:underline">
              {card.title}
            </Link>
            {card.featured && <Official t={t} className="text-[13px]" />}
          </h3>
          <span className="text-[13px]">
            <SignalBadge count={card.signalCount} level={card.signalLevel} type={card.type} kinds={card.kinds} codeRead={card.codeRead} />
          </span>
        </div>
        <p className="mt-1 text-pretty text-[15px] leading-relaxed">{why}</p>
        {needs && <p className="mt-1.5 text-pretty text-[13px] text-muted">{needs}</p>}
      </div>
    </li>
  );
}

async function Goals({ type, goals, needs: label }: { type: "mcp" | "skill"; goals: Goal[]; needs: string }) {
  await connection(); // DB rows hold Date objects: render at request time
  const [cards, t, lang] = await Promise.all([startCards(type), getT(), getLang()]);
  return offered(cards, goals).map((g) => (
    <section key={g.id} id={g.id} className="mt-14 scroll-mt-32 first:mt-0">
      <h2 className="text-[20px] font-semibold tracking-[-0.01em]">{g.title[lang]}</h2>
      <ul className="mt-3 divide-y divide-line">
        {g.picks.map(({ name, why, needs, card }) => (
          <PickRow key={name} card={card} why={why[lang]} needs={needs && `${label}: ${needs[lang]}`} t={t} />
        ))}
      </ul>
    </section>
  ));
}
