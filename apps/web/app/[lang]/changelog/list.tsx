"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AREAS, type Area } from "@/lib/changelog";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/app/i18n";
import { Icon } from "@/app/material-icon";

type Item = { id: string; date: string; areas: Area[]; title: string; summary: string; text: string };

// Left: title, search and area chips (sticky on wide screens). Right: a timeline, one entry per change.
// Filters live in the address (?q=, ?area=) so a filtered view can be shared; they are replaced, not pushed,
// so Back leaves the page instead of stepping through every keystroke.
export function ChangelogList({ entries }: { entries: Item[] }) {
  const { t, lang } = useI18n();
  const c = t.changelog;
  const [q, setQ] = useState("");
  const [areas, setAreas] = useState<Area[]>([]);

  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    setQ(sp.get("q") ?? "");
    setAreas(sp.getAll("area").filter((a): a is Area => (AREAS as string[]).includes(a)));
  }, []);
  useEffect(() => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    areas.forEach((a) => sp.append("area", a));
    const s = sp.toString();
    history.replaceState(history.state, "", `${location.pathname}${s ? `?${s}` : ""}${location.hash}`);
  }, [q, areas]);

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = entries.filter(
    (e) => (!areas.length || e.areas.some((a) => areas.includes(a))) && words.every((w) => e.text.toLowerCase().includes(w)),
  );
  const filtered = !!q || areas.length > 0;
  const clear = () => {
    setQ("");
    setAreas([]);
  };
  const toggle = (a: Area) => setAreas((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));
  const count = (a: Area) => entries.filter((e) => e.areas.includes(a)).length;
  const date = (d: string) => new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

  return (
    <div className="grid gap-10 pb-16 pt-6 sm:pt-10 lg:grid-cols-[300px_1fr] lg:gap-20">
      <aside className="space-y-6 lg:sticky lg:top-[97px] lg:self-start">
        <div>
          <h1 className="text-[36px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">{c.title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{c.lead}</p>
        </div>
        <label className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-bg px-4 transition-colors focus-within:border-fg/50">
          <Icon name="search" size={18} className="text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQ("")}
            placeholder={c.search}
            aria-label={c.search}
            className="w-full bg-transparent text-[14px] outline-none placeholder:text-muted"
          />
        </label>
        <div className="space-y-3">
          <div role="group" aria-label={c.areaAria} className="flex flex-wrap gap-2">
            {AREAS.map((a) => {
              const on = areas.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(a)}
                  className={`press flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors ${on ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-muted hover:text-fg"}`}
                >
                  {on && <Icon name="check" size={14} />}
                  {c.areas[a]}
                  <span className={`tabular-nums ${on ? "text-bg/70" : "text-muted/70"}`}>{count(a)}</span>
                </button>
              );
            })}
          </div>
          <p aria-live="polite" className="flex h-5 items-center gap-3 text-[13px] text-muted">
            {filtered && (
              <>
                <span>{fmt(c.shown, { n: shown.length, total: entries.length })}</span>
                <button type="button" onClick={clear} className="text-fg underline underline-offset-2 hover:no-underline">
                  {c.reset}
                </button>
              </>
            )}
          </p>
        </div>
      </aside>

      {shown.length === 0 ? (
        <div className="self-start rounded-card border border-dashed border-line px-6 py-10 text-center text-[14px] text-muted">
          <p>{c.empty}</p>
          <button type="button" onClick={clear} className="press mt-4 rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-on-accent">
            {c.reset}
          </button>
        </div>
      ) : (
        <ol className="relative">
          {/* The rail behind the dots. */}
          <span aria-hidden className="absolute bottom-2 left-[5px] top-2 w-px bg-line" />
          {shown.map((e, i) => (
            <li key={e.id} id={e.id} className="group relative scroll-mt-4 pb-12 pl-8 last:pb-0 sm:grid sm:grid-cols-[150px_1fr] sm:gap-x-8">
              <span
                aria-hidden
                className={`absolute left-0 top-[7px] size-[11px] rounded-full border-2 ${i === 0 && !filtered ? "border-fg bg-fg" : "border-line bg-bg"}`}
              />
              <a href={`#${e.id}`} className="relative z-10 block w-fit pt-0.5 text-[13px] tabular-nums text-muted hover:text-fg">
                <time dateTime={e.date}>{date(e.date)}</time>
              </a>
              <div className="mt-1 sm:mt-0">
                {/* The title links to the entry's page and stretches over the whole entry; the date and area chips sit above it. */}
                <h2 className="text-[20px] font-semibold leading-snug tracking-[-0.01em]">
                  <Link href={`/changelog/${e.id}`} className="underline-offset-4 after:absolute after:inset-0 group-hover:underline">
                    {e.title}
                  </Link>
                </h2>
                <p className="mt-2 max-w-[68ch] text-[15px] leading-relaxed text-muted">{e.summary}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <ul className="relative z-10 flex flex-wrap gap-1.5">
                  {e.areas.map((a) => (
                    <li key={a}>
                      <button
                        type="button"
                        onClick={() => !areas.includes(a) && toggle(a)}
                        className="press rounded-full border border-line px-2.5 py-0.5 text-[12px] text-muted hover:border-muted hover:text-fg"
                      >
                        {c.areas[a]}
                      </button>
                    </li>
                  ))}
                </ul>
                <span aria-hidden className="inline-flex items-center gap-1 text-[13px] font-medium text-fg/80 group-hover:text-fg">
                  {c.more}
                  <Icon name="arrowForward" size={15} className="transition-transform group-hover:translate-x-0.5" />
                </span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
