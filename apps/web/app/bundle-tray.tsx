"use client";

import { useId, useState } from "react";
import { CLIENTS } from "@/lib/install-config";
import { CLIENT_TARGETS } from "@/lib/item-install";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { saveBundle, useBundle } from "./bundle-store";
import { setClient, useClient } from "./client-pref";
import { Code } from "./code";
import { useI18n } from "./i18n";

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" className={`tray-chev h-3.5 w-3.5 ${open ? "" : "rotate-180"}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 6l4 4 4-4" />
  </svg>
);

const SHOWN = 2; // rows listed before "Show more": from 3 picks on, the rest fold under it

// The bundle tray: hidden while nothing is picked, then a small bar at the bottom of every page.
// Opened, it lists the picks and gives one install command. Not a modal: the page stays usable behind it.
export function BundleTray() {
  const picks = useBundle();
  // The bar keeps its last picks while it goes down.
  const [items, setItems] = useState(picks);
  if (picks.length && items !== picks) setItems(picks);
  const gone = !picks.length;
  const client = useClient();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const panel = useId();
  if (!items.length) return null;

  const target = CLIENT_TARGETS[client];
  const skipped = items.filter((r) => (r.type === "skill" && !target?.skills) || (r.type === "rule" && !target?.rules));
  const high = items.filter((r) => r.level === "high");
  const command = `npx @duom/cli add ${items.map((r) => r.name).join(" ")} --client ${client}`;

  const types = t.card.types as Record<string, string>;
  const row = (r: (typeof items)[number]) => (
    <li key={r.name} className="fade-in flex h-11 items-center gap-3 pl-3 pr-1.5">
      <span className="w-12 shrink-0 rounded-[5px] border border-line text-center text-[10px] font-semibold leading-[18px] text-muted">{types[r.type] ?? r.type}</span>
      <span className="min-w-0 flex-1 truncate text-[14px]">{r.title}</span>
      {r.level === "high" && <span className="shrink-0 rounded-full border border-sev-high/50 px-2 text-[11px] font-semibold leading-5 text-sev-high">{t.bundle.highShort}</span>}
      <button
        type="button"
        onClick={() => saveBundle(items.filter((x) => x.name !== r.name))}
        aria-label={fmt(t.bundle.removeAria, { title: r.title })}
        className="press flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-fg"
      >
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </li>
  );

  return (
    <>
      {/* Room at the end of the page so the bar never covers the last row or the footer. */}
      <div className="h-20" aria-hidden />
      <div className="moves @container pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div
          data-open={open}
          data-gone={gone}
          inert={gone}
          onTransitionEnd={(e) => {
            if (!gone || e.target !== e.currentTarget || e.propertyName !== "translate") return;
            setItems([]);
            setOpen(false);
          }}
          className="tray pointer-events-auto overflow-hidden rounded-[18px] border border-line bg-surface shadow-[0_12px_40px_rgba(0,0,0,0.4)]"
        >
          {/* Opens and goes down softly (globals.css .tray); closed, the panel is inert. */}
          <div className="tray-rows" data-open={open}>
            <div id={panel} inert={!open}>
              <div className="tray-content max-h-[min(62vh,560px)] space-y-5 overflow-y-auto border-b border-line px-4 pb-5 pt-4 sm:px-5">
                <section className="space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">{t.bundle.picked}</h2>
                    <button type="button" onClick={() => saveBundle([])} className="press rounded-md px-1.5 text-[12px] text-muted hover:text-fg">
                      {t.bundle.clear}
                    </button>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-line bg-bg">
                    <ul className="divide-y divide-line">{items.slice(0, SHOWN).map(row)}</ul>
                    {items.length > SHOWN && (
                      <>
                        <div className="tray-rows" data-open={more}>
                          <div inert={!more}>
                            <ul className="divide-y divide-line border-t border-line">{items.slice(SHOWN).map(row)}</ul>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-expanded={more}
                          onClick={() => setMore(!more)}
                          className="press flex h-10 w-full items-center justify-center gap-1.5 border-t border-line text-[13px] text-muted hover:bg-surface hover:text-fg"
                        >
                          {more ? t.bundle.less : fmt(t.bundle.more, { n: items.length - SHOWN })}
                          <Chevron open={!more} />
                        </button>
                      </>
                    )}
                  </div>
                  {high.length > 0 && (
                    <p role="note" className="rounded-xl border border-sev-high/40 bg-sev-high/5 px-3 py-2.5 text-[13px] leading-5 text-sev-high">
                      {fmt(t.bundle.high, { list: high.map((r) => r.title).join(", ") })}
                    </p>
                  )}
                </section>

                <section className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">{t.bundle.installAll}</h2>
                    <label className="flex items-center gap-2 text-[13px]">
                      <span className="text-muted">{t.install.installFor}</span>
                      <select value={client} onChange={(e) => setClient(e.target.value)} className="h-8 rounded-full border border-line bg-bg px-3 text-[13px] text-fg">
                        {CLIENTS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <Code text={command} wrap />
                  <ul className="space-y-1.5 text-[12px] leading-5 text-muted">
                    <li className="flex gap-2"><span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted/60" />{t.bundle.how}</li>
                    {items.some((r) => r.type !== "mcp") && (
                      <li className="flex gap-2">
                        <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted/60" />
                        <span>
                          {rich(t.bundle.keyNote, {
                            link: (
                              <a href="/account/keys" className="text-fg underline underline-offset-2">
                                {t.bundle.keyLink}
                              </a>
                            ),
                          })}
                        </span>
                      </li>
                    )}
                    {skipped.length > 0 && (
                      <li className="flex gap-2">
                        <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted/60" />
                        {fmt(t.bundle.skipNote, { client: CLIENTS.find((c) => c.id === client)!.label, list: skipped.map((r) => r.title).join(", ") })}
                      </li>
                    )}
                  </ul>
                </section>
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panel}
            onClick={() => setOpen(!open)}
            className="flex h-14 w-full items-center justify-between gap-3 px-4 text-[14px] transition-colors hover:bg-bg/40 sm:px-5"
          >
            <span aria-live="polite" className="flex items-center gap-2.5 font-medium">
              <span key={items.length} className="pop flex h-6 min-w-6 items-center justify-center rounded-full bg-fg px-1.5 text-[12px] font-semibold tabular-nums text-bg">
                {items.length}
              </span>
              {t.bundle.title}
              {high.length > 0 && <span className="text-[12px] font-semibold text-sev-high">{fmt(t.bundle.highCount, { n: high.length })}</span>}
            </span>
            <span className="flex items-center gap-1.5 text-[13px] text-muted">
              {open ? t.bundle.hide : t.bundle.show}
              <Chevron open={open} />
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
