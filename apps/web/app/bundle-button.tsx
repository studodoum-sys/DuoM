"use client";

import { useEffect, useState } from "react";
import { fmt } from "@/lib/i18n/config";
import { BUNDLE_MAX } from "@/lib/bundle";
import { type BundleItem, saveBundle, useBundle } from "./bundle-store";
import { useI18n } from "./i18n";

const Plus = () => (
  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 16 16" className="pop h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 8.5l3.2 3L13 4.5" />
  </svg>
);

// Add / remove toggle for one item: small on list cards, full size on item pages.
// On a card it sits above the card's stretched link (relative z-10), so pressing it never opens the page.
export function BundleButton({ item, small = false }: { item: BundleItem; small?: boolean }) {
  const items = useBundle();
  const { t } = useI18n();
  const [note, setNote] = useState("");
  const inIt = items.some((x) => x.name === item.name);
  const full = !inIt && items.length >= BUNDLE_MAX;
  // A full bundle still takes the press, so a phone (no hover tooltip) can say why nothing was added.
  const toggle = () => {
    if (full) return setNote(fmt(t.bundle.full, { n: BUNDLE_MAX }));
    setNote(saveBundle(inIt ? items.filter((x) => x.name !== item.name) : [...items, item]) ? "" : t.bundle.saveError);
  };
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(""), 2800);
    return () => clearTimeout(id);
  }, [note]);
  const label = fmt(inIt ? t.bundle.removeAria : t.bundle.addAria, { title: item.title });
  // On cards: no repeated word, just a faint 24px circle (always visible, so people find it; stronger on card hover or focus)
  // inside a 36px tap area. Added items show a solid check.
  if (small)
    return (
      <span data-tour="bundle" className="relative z-10 -m-1.5 inline-flex">
        <button
          type="button"
          onClick={toggle}
          aria-disabled={full}
          aria-pressed={inIt}
          aria-label={label}
          title={full ? fmt(t.bundle.full, { n: BUNDLE_MAX }) : label}
          className="press flex h-11 w-11 items-center justify-center rounded-full md:h-9 md:w-9 aria-disabled:opacity-40 focus-visible:outline-none"
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${inIt ? "border-fg bg-fg text-bg" : "border-line text-muted/70 group-hover:border-muted/70 group-hover:text-fg"} [button:focus-visible>&]:ring-2 [button:focus-visible>&]:ring-accent`}
          >
            {inIt ? <Check /> : <Plus />}
          </span>
        </button>
        {note && (
          <span role="status" className="fade-in absolute bottom-full right-0 mb-1.5 whitespace-nowrap rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[12px] text-fg shadow-[0_6px_20px_rgba(0,0,0,0.35)]">
            {note}
          </span>
        )}
      </span>
    );
  const look = inIt ? "border-fg bg-fg text-bg hover:bg-fg/90" : "border-line text-fg hover:border-muted/60 hover:bg-bg";
  return (
    <span className="relative z-10 inline-flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        aria-disabled={full}
        aria-pressed={inIt}
        aria-label={label}
        title={full ? fmt(t.bundle.full, { n: BUNDLE_MAX }) : undefined}
        className={`press inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors aria-disabled:opacity-40 ${look} h-10 px-4 text-[14px]`}
      >
        {inIt ? <Check /> : <Plus />}
        {inIt ? t.bundle.added : t.bundle.add}
      </button>
      {note && <span role="status" className="fade-in text-[12px] text-muted">{note}</span>}
    </span>
  );
}
