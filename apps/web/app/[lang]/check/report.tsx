"use client";

import Link from "next/link";
import type { Ref } from "react";
import { evidenceText, SEV, withLinks } from "@/app/advisory-links";
import { useI18n } from "@/app/i18n";
import { Icon } from "@/app/material-icon";
import { ServerIcon } from "@/app/server-card";
import { fmt } from "@/lib/i18n/config";
import type { Shown } from "@/lib/malware";

export type ReportRow = {
  key: string;
  title: string;
  icon?: string | null;
  href?: string;
  sub?: string; // version or command, small and in code type
  note?: string; // what the answer is based on, or why there is none
  busy?: boolean;
  checked?: "full" | "part" | "none"; // not given: an example
  signals: Shown[];
  onRemove?: () => void;
};
const SHAPE = { high: "⬣", medium: "▲", low: "●", info: "●" } as const;
const LEVELS = ["high", "medium", "low"] as const;

// The right side of /check: one line per server with everything DuoM found, under a count of the signals at each level. Notes
// are counted only when there are some.
export function Report({ rows, title, foot, heading, howPage = "/malware", children }: { rows: ReportRow[]; title: string; foot?: React.ReactNode; howPage?: string; heading?: Ref<HTMLHeadingElement>; children?: React.ReactNode }) {
  const { t, lang } = useI18n();
  const all = rows.flatMap((r) => r.signals);
  return (
    <section className="flex min-w-0 flex-col rounded-[24px] bg-surface p-5 sm:p-8">
      <div aria-live="polite" className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 ref={heading} tabIndex={-1} className="scroll-mt-8 text-balance text-[20px] [&:lang(ja),&:lang(zh)]:break-keep font-semibold tracking-[-0.02em] outline-none!">
          {title}
        </h2>
        <ul className="flex flex-wrap gap-x-3 text-[14px] sm:gap-x-5">
          {[...LEVELS, ...(all.some((s) => s.severity === "info") ? (["info"] as const) : [])].map((l) => {
            const n = all.filter((s) => s.severity === l).length;
            return (
              <li key={l} className={`flex items-center gap-1.5 whitespace-nowrap ${n ? "" : "text-muted"}`}>
                <span aria-hidden className={n ? SEV[l] : ""}>
                  {SHAPE[l]}
                </span>
                {t.signals.severity[l]} <span className="font-semibold tabular-nums">{n}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {children}
      <ul className="mt-4 divide-y divide-line">
        {rows.map((r) => (
          <li key={r.key} className="fade-in flex gap-4 py-5">
            <ServerIcon icon={r.icon ?? null} name={r.key} title={r.title} size={40} />
            <div className="min-w-0 flex-1">
              <div className="flex min-h-10 items-center gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[16px] font-semibold leading-snug tracking-[-0.015em]">
                    {r.href ? (
                      <Link href={r.href} className="hover:underline">
                        {r.title}
                      </Link>
                    ) : (
                      r.title
                    )}
                  </h3>
                  {r.sub && <p className="truncate font-mono text-[12px] text-muted" title={r.sub}>{r.sub}</p>}
                </div>
                {r.busy ? (
                  <span className="shrink-0 animate-pulse text-[14px] text-muted">{t.check.looking}</span>
                ) : (
                  <span className="shrink-0 text-[14px] text-muted empty:hidden">{r.checked === "none" ? t.check.notChecked : r.checked === "part" ? t.check.partly : !r.signals.length && t.card.noSignals}</span>
                )}
                {r.onRemove && (
                  <button type="button" onClick={r.onRemove} aria-label={fmt(t.check.pickRemove, { name: r.title })} title={fmt(t.check.pickRemove, { name: r.title })} className="press -mr-2 grid size-9 shrink-0 place-items-center rounded-btn text-muted hover:bg-line hover:text-fg">
                    <Icon name="close" size={16} />
                  </button>
                )}
              </div>
              {(r.signals.length > 0 || r.note) && (
                <ul className="mt-2 space-y-2.5 text-[14px] leading-relaxed">
                  {r.signals.map((s, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span aria-hidden className={`shrink-0 ${SEV[s.severity]}`}>
                        {SHAPE[s.severity]}
                      </span>
                      <span className="min-w-0 text-balance">
                        <span className="sr-only">{t.signals.severity[s.severity]}: </span>
                        {t.signals.messages[s.message] ?? s.message}
                        {s.evidence !== r.sub && <span className="block break-words font-mono text-[12px] leading-5 text-muted">{withLinks(evidenceText(s, t, lang))}</span>}
                        {s.how && (
                          <Link href={howPage + s.how} className="text-[13px] underline underline-offset-2">
                            {t.check.malHow}
                          </Link>
                        )}
                      </span>
                    </li>
                  ))}
                  {r.note && <li className="text-[13px] text-muted">{r.note}</li>}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ul>
      {foot && <p className="mt-auto border-t border-line pt-4 text-pretty text-[13px] leading-5 text-muted">{foot}</p>}
    </section>
  );
}
