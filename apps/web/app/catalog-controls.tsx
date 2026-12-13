"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { CATEGORIES } from "@/lib/categories";
import { listHref, RUNS, SORTS, TYPES, type ListParams } from "@/lib/catalog-params";
import { fmt } from "@/lib/i18n/config";
import { num } from "@/lib/format";
import { CLIENTS } from "@/lib/install-config";
import { setClient, useClient } from "./client-pref";
import { useI18n } from "./i18n";


// makers: official skill makers for the maker filter (skills tab only).
// shelves: the plain skills tab, where chips and the maker row already do what the two dropdowns do.
export function CatalogControls({ params, total, makers, shelves }: { params: ListParams; total: number; makers?: { id: string; name: string; count: number }[]; shelves?: boolean }) {
  const router = useRouter();
  const { t, lang } = useI18n();
  const [pending, start] = useTransition();
  // Buttons show the new choice at once; the list follows when the server answers.
  const [shown, setShown] = useOptimistic(params);
  const [q, setQ] = useState(params.q);
  const [pushed, setPushed] = useState(params.q);
  // The header tabs can clear the search; follow that, but never overwrite what is still being typed.
  const [seen, setSeen] = useState(params.q);
  if (params.q !== seen) {
    setSeen(params.q);
    if (params.q !== pushed) setQ(params.q);
  }
  const client = useClient();
  const sp = useSearchParams();
  // ?client= in a shared link picks the tool once; after that the choice lives in localStorage.
  const linked = sp.get("client");
  useEffect(() => {
    if (linked) setClient(linked);
  }, [linked]);
  const href = (p: ListParams, c = client) => {
    const h = listHref(p);
    return `${h}${h.includes("?") ? "&" : "?"}client=${c}`;
  };
  const go = (p: Partial<ListParams>) => {
    const next = { ...params, ...p };
    if (p.q !== undefined) setPushed(p.q);
    start(() => {
      setShown(next);
      router.replace(href(next), { scroll: false });
    });
  };
  const pickClient = (c: string) => {
    setClient(c);
    router.replace(href(params, c), { scroll: false });
  };

  // Results follow the typing, 250ms after the last key. A search looks through every type.
  useEffect(() => {
    if (q.trim() === params.q) return;
    const t = setTimeout(() => go({ q: q.trim(), type: q.trim() ? "all" : "mcp", run: "", all: false }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const chip = (active: boolean) => `press rounded-full px-3 py-1 text-[13px] ${active ? "bg-surface text-fg" : "text-muted hover:text-fg"}`;
  const isMcp = shown.type === "mcp";
  // Phones: sort, tool and filters fold behind one button so the first card sits in the first screen. From sm up: always shown.
  const [open, setOpen] = useState(false);
  const fold = open ? "flex" : "hidden sm:flex";
  const active = [shown.sort !== "popular", !!shown.run, !!shown.cat, !!shown.by, shown.all].filter(Boolean).length;

  return (
    <div className="space-y-4">
      {/* Thin bar at the top of the page while a new list loads. */}
      <div aria-hidden className={`fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-fg transition-transform duration-700 ${pending ? "scale-x-75" : "scale-x-0 duration-0"}`} />
      <div className="flex flex-wrap items-center gap-3">
        <div id="catalog-sort" className={`${fold} gap-1`} role="tablist" aria-label={t.catalog.sortAria}>
          {SORTS.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={shown.sort === s.id}
              onClick={() => go({ sort: s.id })}
              className={`press rounded-full px-5 py-2.5 text-[17px] ${shown.sort === s.id ? "bg-surface text-fg" : "text-muted hover:text-fg"}`}
            >
              {t.catalog.sorts[s.id]}
            </button>
          ))}
        </div>
        <label className={`tool-pick ml-auto ${fold} h-12 items-center gap-2 rounded-full border border-line pl-4 pr-3 text-[14px] text-muted`}>
          {t.catalog.myTool}
          <select value={client} onChange={(e) => pickClient(e.target.value)} className="h-full bg-transparent pr-1 font-medium text-fg outline-none">
            {CLIENTS.map((c) => (
              <option key={c.id} value={c.id} className="bg-surface">
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex w-full gap-2 sm:max-w-sm">
        <label className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full border border-line px-5 transition-colors focus-within:border-fg/50">
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-muted">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            data-tour="search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.catalog.placeholder[shown.type] ?? t.catalog.placeholder.other}
            aria-label={t.catalog.searchAria}
            className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
        </label>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="catalog-sort catalog-filters"
          onClick={() => setOpen(!open)}
          className={`press h-12 shrink-0 rounded-full border px-4 text-[14px] sm:hidden ${open ? "border-muted text-fg" : "border-line text-muted"}`}
        >
          {t.catalog.filters}
          {active > 0 && <span className="ml-1.5 text-fg">{active}</span>}
        </button>
        </div>
      </div>

      {/* While searching, the type chips stay visible on phones too: they narrow the results. */}
      <div id="catalog-filters" className={`${open || shown.q ? "flex" : "hidden sm:flex"} flex-wrap items-center gap-2 text-muted`}>
        {shown.q && (
          <div className="flex gap-1" role="group" aria-label={t.catalog.typeAria}>
            {[{ id: "all" }, ...TYPES].map((x) => (
              <button key={x.id} aria-pressed={shown.type === x.id} className={chip(shown.type === x.id)} onClick={() => go({ type: x.id, run: "", all: false })}>
                {x.id === "all" ? t.catalog.all : t.nav.types[x.id]}
              </button>
            ))}
          </div>
        )}
        {isMcp && (
          <div className="flex gap-1" role="group" aria-label={t.catalog.runAria}>
            {[{ id: "", label: t.catalog.all }, ...RUNS].map((r) => (
              <button key={r.id} aria-pressed={shown.run === r.id} className={chip(shown.run === r.id)} onClick={() => go({ run: r.id })}>
                {r.id === "remote" ? t.catalog.remote : r.label}
              </button>
            ))}
          </div>
        )}
        {(isMcp || (shown.type === "skill" && !shelves)) && (
          <select aria-label={t.catalog.categoryAria} className="press h-7 rounded-full border border-line bg-bg px-3 text-[13px] text-muted hover:text-fg" value={shown.cat} onChange={(e) => go({ cat: e.target.value })}>
            <option value="">{t.catalog.allCategories}</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {t.categories[c.id]}
              </option>
            ))}
            <option value="other">{t.categories.other}</option>
          </select>
        )}
        {makers && !shelves && (
          <select aria-label={t.catalog.makerAria} className="press h-7 rounded-full border border-line bg-bg px-3 text-[13px] text-muted hover:text-fg" value={shown.by ?? ""} onChange={(e) => go({ by: e.target.value })}>
            <option value="">{t.catalog.allMakers}</option>
            {makers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.count})
              </option>
            ))}
          </select>
        )}
        {isMcp && (
          <label className="press flex cursor-pointer items-center gap-2 rounded-full px-2 py-1 text-[13px] hover:text-fg" title={t.catalog.showAllTip}>
            <input type="checkbox" checked={shown.all} onChange={(e) => go({ all: e.target.checked })} className="peer sr-only" />
            {/* Drawn box in the same tone as the chips; the real input stays for keyboard and screen readers. */}
            <span
              aria-hidden
              className="flex h-4 w-4 items-center justify-center rounded-[5px] border border-line peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fg"
            >
              {shown.all && (
                <svg viewBox="0 0 16 16" className="h-3 w-3 text-bg" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M3.5 8.5 6.5 11.5 12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            {t.catalog.showAll}
          </label>
        )}
        <span aria-live="polite" className={`ml-auto text-[13px] ${pending ? "opacity-50" : ""}`}>
          {fmt(t.catalog.count[params.type] ?? t.catalog.count.all, { n: num(total, lang) })}
          {isMcp && !shown.all && (
            <span
              className="ml-1 cursor-help text-muted"
              title={t.catalog.countInfo}
            >
              ⓘ
            </span>
          )}
          {/* What a skill is, for visitors new to them: the docs explain it with a video. */}
          {params.type === "skill" && (
            <>
              <span className="mx-2 text-line">|</span>
              <Link href="/docs#skills" className="text-muted hover:text-fg">
                {t.catalog.whatSkill}
              </Link>
            </>
          )}
          {/* What the number on each card means, on the same line instead of a row of its own. */}
          {params.sort !== "updated" && params.sort !== "new" && params.type !== "stack" && params.type !== "rule" && (
            <>
              <span className="mx-2 text-line">|</span>
              <Link href="/docs#popularity" className="text-muted hover:text-fg" title={t.catalog.popularityTip}>
                {t.catalog.popularity} ⓘ
              </Link>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
