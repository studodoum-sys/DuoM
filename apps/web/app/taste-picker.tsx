"use client";

import { useState } from "react";
import { SEV } from "@/app/advisory-links";
import { useI18n } from "@/app/i18n";
import Link from "@/app/lang-link";
import { Tile, tiles } from "@/app/server-picker";
import { countStep } from "@/app/step";
import { WatchAll } from "@/app/watch-button";
import { fmt } from "@/lib/i18n/config";

export type Taste = {
  name: string;
  title: string;
  icon: string | null;
  problem: { severity: keyof typeof SEV; from: string; to: string | null; malware: boolean } | null;
  answer: string;
  facts: string[];
};
const link = "underline decoration-line underline-offset-4 hover:decoration-fg";

// Press a server you know and see right there what DuoM found in it: no account, no typing, no other page.
export function TastePicker({ picks, open }: { picks: Taste[]; open: string | null }) {
  const { t } = useI18n();
  const x = t.taste;
  const [name, setName] = useState(open);
  const one = picks.find((p) => p.name === name);
  const p = one?.problem;
  return (
    <section className="border-t border-line pt-7">
      <h2 className="text-balance text-[20px] font-semibold tracking-[-0.015em]">{x.title}</h2>
      <p className="mt-1 text-balance text-[14px] leading-relaxed text-muted">{x.sub}</p>
      <ul className={`mt-4 ${tiles}`}>
        {picks.map((s) => (
          <Tile
            key={s.name}
            p={s}
            on={s.name === name}
            toggle={() => {
              if (s.name === name) return setName(null);
              setName(s.name);
              countStep("taste");
            }}
          />
        ))}
      </ul>
      <div aria-live="polite">
        {one && (
          <div key={one.name} className="fade-in pt-7">
            <h3 className="wrap-anywhere text-[15px] font-medium">{one.facts.length ? fmt(x.has, { title: one.title }) : one.title}</h3>
            {one.facts.length > 0 && (
              <ul className="mt-2 space-y-1 text-pretty text-[21px] font-semibold leading-[1.4] tracking-[-0.025em] sm:text-[24px]">
                {one.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            {p ? (
              <p className="mt-3 flex gap-2 text-[15px] leading-6">
                <span className={SEV[p.severity]} role="img" aria-label={t.signals.severity[p.severity]}>
                  ▲
                </span>
                <span>
                  {fmt(p.malware ? t.mine.malware : t.mine.vuln, { v: p.from })}
                  {p.to && <span className="block text-muted">{fmt(t.mine.change, { v: p.to })}</span>}
                </span>
              </p>
            ) : (
              <p className="mt-3 text-pretty text-[15px] leading-6 text-muted">{one.answer}</p>
            )}
            <p className="mb-7 mt-3 text-[14px]">
              <Link href={`/servers/${one.name}`} className={link}>
                {t.code.short.see}
              </Link>
            </p>
            <WatchAll servers={[one]} leftOut={[]} on={null} />
          </div>
        )}
      </div>
      <p className={`text-[14px] text-muted ${one ? "pb-7" : "py-5"}`}>
        <Link href="/check" className={`hover:text-fg ${link}`}>
          {x.other}
        </Link>
      </p>
    </section>
  );
}
