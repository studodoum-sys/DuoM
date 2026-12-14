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
import { Icon } from "@/app/material-icon";


// makers: official skill makers for the maker filter (skills tab only).
// shelves: the plain skills tab, where chips and the maker row already do what the two dropdowns do.
export function CatalogControls({ params, total, makers, shelves, hero = false, starter }: { params: ListParams; total: number; makers?: { id: string; name: string; count: number }[]; shelves?: boolean; hero?: boolean; starter?: React.ReactNode }) {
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

  const pick = "press h-9 rounded-full border border-line bg-bg pl-3.5 pr-2 text-[13px] text-fg/80 transition-colors hover:border-fg/30";

  const searchRow = (
    <label className={`flex min-w-0 items-center gap-3 rounded-full border border-line bg-bg px-5 transition-colors focus-within:border-fg/50 ${hero ? "mx-auto h-14 w-full max-w-3xl shadow-[0_1px_3px_rgb(0_0_0/0.05)]" : "h-11 w-full sm:ml-auto sm:max-w-xs"}`}>
      <Icon name="search" size={20} className="shrink-0 text-muted" />
      <input
        data-tour="search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.catalog.placeholder[shown.type] ?? t.catalog.placeholder.other}
        aria-label={t.catalog.searchAria}
        className="w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-muted"
      />
    </label>
  );

  // Two rows under the search: what to see (sort tabs, then the filters as plain dropdowns), and one quiet line of facts.
  // Phones: the first row folds behind the Filters button so the first card sits in the first screen.
  return (
    <div className="space-y-3">
      {/* Thin bar at the top of the page while a new list loads. */}
      <div aria-hidden className={`fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-fg transition-transform duration-700 ${pending ? "scale-x-75" : "scale-x-0 duration-0"}`} />
      {hero && searchRow}
      {hero && starter}
      <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${hero ? "!mt-8" : ""}`}>
        <div id="catalog-sort" className={`${fold} gap-6`} role="tablist" aria-label={t.catalog.sortAria}>
          {SORTS.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={shown.sort === s.id}
              onClick={() => go({ sort: s.id })}
              className={`press relative py-2 text-[15px] transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-fg after:transition-transform ${shown.sort === s.id ? "font-semibold text-fg after:scale-x-100" : "text-muted after:scale-x-0 hover:text-fg"}`}
            >
              {t.catalog.sorts[s.id]}
            </button>
          ))}
        </div>
        <div id="catalog-filters" className={`${fold} flex-wrap items-center gap-2`}>
          {isMcp && (
            <select aria-label={t.catalog.runAria} className={pick} value={shown.run} onChange={(e) => go({ run: e.target.value })}>
              <option value="">{t.catalog.runAll}</option>
              {RUNS.map((r) => (
                <option key={r.id} value={r.id}>
                  {t.catalog.runNames[r.id]}
                </option>
              ))}
            </select>
          )}
          {(isMcp || (shown.type === "skill" && !shelves)) && (
            <select aria-label={t.catalog.categoryAria} className={pick} value={shown.cat} onChange={(e) => go({ cat: e.target.value })}>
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
            <select aria-label={t.catalog.makerAria} className={pick} value={shown.by ?? ""} onChange={(e) => go({ by: e.target.value })}>
              <option value="">{t.catalog.allMakers}</option>
              {makers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.count})
                </option>
              ))}
            </select>
          )}
          <label className={`tool-pick flex items-center gap-1.5 ${pick}`}>
            <span className="text-muted">{t.catalog.myTool}</span>
            <select value={client} onChange={(e) => pickClient(e.target.value)} className="h-full bg-transparent font-medium text-fg outline-none">
              {CLIENTS.map((c) => (
                <option key={c.id} value={c.id} className="bg-surface">
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!hero && searchRow}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line pb-3 text-[12.5px] text-muted">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="catalog-sort catalog-filters"
          onClick={() => setOpen(!open)}
          className={`press h-8 shrink-0 rounded-full border px-3.5 text-[13px] sm:hidden ${open ? "border-muted text-fg" : "border-line text-muted"}`}
        >
          {t.catalog.filters}
          {active > 0 && <span className="ml-1.5 text-fg">{active}</span>}
        </button>
        {/* While searching, the type chips narrow the results (shown on phones too). */}
        {shown.q && (
          <div className="flex gap-1" role="group" aria-label={t.catalog.typeAria}>
            {[{ id: "all" }, ...TYPES].map((x) => (
              <button key={x.id} aria-pressed={shown.type === x.id} className={chip(shown.type === x.id)} onClick={() => go({ type: x.id, run: "", all: false })}>
                {x.id === "all" ? t.catalog.all : t.nav.types[x.id]}
              </button>
            ))}
          </div>
        )}
        <span aria-live="polite" className={`flex items-center ${pending ? "opacity-50" : ""}`}>
          <span className="text-fg/80">{fmt(t.catalog.count[params.type] ?? t.catalog.count.all, { n: num(total, lang) })}</span>
          {isMcp && !shown.all && (
            <span className="ml-1 cursor-help" title={t.catalog.countInfo}>
              ⓘ
            </span>
          )}
          {isMcp && (
            <label className="press ml-4 flex cursor-pointer items-center gap-1.5 hover:text-fg" title={t.catalog.showAllTip}>
              <input type="checkbox" checked={shown.all} onChange={(e) => go({ all: e.target.checked })} className="peer sr-only" />
              <span
                aria-hidden
                className="flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border border-line peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fg"
              >
                {shown.all && <Icon name="check" size={12} className="text-bg" />}
              </span>
              {t.catalog.showAll}
            </label>
          )}
          {/* What a skill is, for visitors new to them: the docs explain it with a video. */}
          {params.type === "skill" && (
            <Link href="/docs#skills" className="ml-4 hover:text-fg">
              {t.catalog.whatSkill}
            </Link>
          )}
          {params.sort !== "updated" && params.sort !== "new" && params.type !== "stack" && params.type !== "rule" && (
            <Link href="/docs#popularity" className="ml-4 hidden hover:text-fg sm:inline" title={t.catalog.popularityTip}>
              {t.catalog.popularity} ⓘ
            </Link>
          )}
        </span>
      </div>
    </div>
  );
}
