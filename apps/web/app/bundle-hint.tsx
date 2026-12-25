"use client";

import { useEffect, useState } from "react";
import { useBundle } from "./bundle-store";
import { useI18n } from "./i18n";

export const SEEN = "duom.hint.bundle";

// One-time hint for first visitors: a ring around the first card's + button and a line at the bottom of the screen, where
// the bundle will appear, so no card is covered. Shown on one page only.
// Skipped while the signed-in tour is open (it covers this).
export function BundleHint() {
  const items = useBundle();
  const { t } = useI18n();
  const [box, setBox] = useState<DOMRect | null>(null);
  // Closed for good on this page: the scroll and resize listeners below would otherwise place it again.
  const [closed, setClosed] = useState(false);

  const dismiss = () => {
    setClosed(true);
    setBox(null);
    try {
      localStorage.setItem(SEEN, "1");
    } catch {}
  };

  useEffect(() => {
    if (closed) return;
    if (items.length) return dismiss();
    let seen = true;
    try {
      seen = !!localStorage.getItem(SEEN);
    } catch {}
    if (seen) return;
    let el: HTMLElement | null = null;
    let io: IntersectionObserver | undefined;
    let visible = false;
    const place = () => {
      if (el && visible) {
        // Seen once is enough: it stays on this page until dismissed or the + scrolls away, and never comes back.
        try {
          localStorage.setItem(SEEN, "1");
        } catch {}
      }
      setBox(el && visible ? el.getBoundingClientRect() : null);
    };
    // After the list has settled; shown while the first card's + is on screen (on phones that can be after a scroll).
    const id = setTimeout(() => {
      if (document.querySelector("[data-tour-dialog]")) return;
      el = document.querySelector<HTMLElement>('[data-tour="bundle"]:not([inert] *)');
      if (!el) return;
      io = new IntersectionObserver(([e]) => ((visible = e.isIntersecting), place()), { rootMargin: "-80px 0px -90px 0px" });
      io.observe(el);
      addEventListener("scroll", place, { passive: true });
      addEventListener("resize", place);
    }, 1200);
    return () => (clearTimeout(id), io?.disconnect(), removeEventListener("scroll", place), removeEventListener("resize", place));
  }, [items.length, closed]);

  if (!box || closed) return null;
  return (
    <>
      {/* a ring around the + the bubble talks about */}
      <span
        aria-hidden
        className="pointer-events-none fixed z-50 rounded-full ring-2 ring-accent ring-offset-2 ring-offset-surface"
        style={{ left: box.left + box.width / 2 - 14, top: box.top + box.height / 2 - 14, width: 28, height: 28 }}
      />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div role="status" className="fade-in pointer-events-auto flex max-w-xl items-center gap-4 rounded-card border border-line bg-surface py-3 pl-5 pr-3 text-[14px] leading-5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
          <p>
            <span className="block font-medium">{t.bundle.hint}</span>
            <span className="mt-0.5 block text-pretty text-[13px] text-muted">{t.bundle.hintNote}</span>
          </p>
          <button type="button" onClick={dismiss} className="press btn btn-sm btn-main shrink-0">
            {t.bundle.hintOk}
          </button>
        </div>
      </div>
    </>
  );
}
