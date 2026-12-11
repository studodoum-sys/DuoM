"use client";

import { useState } from "react";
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
  const [failed, setFailed] = useState(false);
  const inIt = items.some((x) => x.name === item.name);
  const full = !inIt && items.length >= BUNDLE_MAX;
  const toggle = () => setFailed(!saveBundle(inIt ? items.filter((x) => x.name !== item.name) : [...items, item]));
  const label = fmt(inIt ? t.bundle.removeAria : t.bundle.addAria, { title: item.title });
  // On cards: no repeated word, just a faint 24px circle (always visible, so people find it; stronger on card hover or focus)
  // inside a 36px tap area. Added items show a solid check.
  if (small)
    return (
      <span className="relative z-10 -m-1.5 inline-flex">
        <button
          type="button"
          onClick={toggle}
          disabled={full}
          aria-pressed={inIt}
          aria-label={label}
          title={full ? fmt(t.bundle.full, { n: BUNDLE_MAX }) : label}
          className="press flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40 focus-visible:outline-none"
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${inIt ? "border-fg bg-fg text-bg" : "border-line text-muted/70 group-hover:border-muted/70 group-hover:text-fg"} [button:focus-visible>&]:ring-2 [button:focus-visible>&]:ring-accent`}
          >
            {inIt ? <Check /> : <Plus />}
          </span>
        </button>
        {failed && <span className="absolute right-0 top-full whitespace-nowrap text-[12px] text-sev-high">{t.bundle.saveError}</span>}
      </span>
    );
  const look = inIt ? "border-fg bg-fg text-bg hover:bg-fg/90" : "border-line text-fg hover:border-muted/60 hover:bg-bg";
  return (
    <span className="relative z-10 inline-flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={full}
        aria-pressed={inIt}
        aria-label={label}
        title={full ? fmt(t.bundle.full, { n: BUNDLE_MAX }) : undefined}
        className={`press inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors disabled:opacity-40 ${look} h-10 px-4 text-[14px]`}
      >
        {inIt ? <Check /> : <Plus />}
        {inIt ? t.bundle.added : t.bundle.add}
      </button>
      {failed && <span className="text-[12px] text-sev-high">{t.bundle.saveError}</span>}
    </span>
  );
}
