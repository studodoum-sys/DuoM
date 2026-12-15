"use client";

import { useEffect, useState } from "react";
import { useBundle } from "./bundle-store";
import { useI18n } from "./i18n";

const SEEN = "duom.hint.bundle";

// One-time hint for first visitors: a small bubble over the first card's + button, shown on one page only.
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
  const W = 260;
  const GAP = 18; // space between the + and the bubble
  // Beside the + on its right when there is room (desktop), else above it (phones). Placed with left/top/bottom and
  // the translate property: the fade-in animation owns transform.
  const right = box.right + GAP + W <= innerWidth - 12;
  const midY = box.top + box.height / 2;
  const style: React.CSSProperties = right
    ? { width: W, left: box.right + GAP, top: midY, translate: "0 -50%" }
    : { width: W, left: Math.min(Math.max(12, box.right - W + 6), innerWidth - W - 12), bottom: innerHeight - box.top + GAP };
  return (
    <>
      {/* a ring around the + the bubble talks about */}
      <span
        aria-hidden
        className="pointer-events-none fixed z-50 rounded-full ring-2 ring-accent ring-offset-2 ring-offset-surface"
        style={{ left: box.left + box.width / 2 - 14, top: midY - 14, width: 28, height: 28 }}
      />
      <div role="status" style={style} className="fade-in fixed z-50 rounded-xl border border-line bg-surface p-3.5 text-[13px] leading-5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
        <p>{t.bundle.hint}</p>
        <div className="mt-2.5 flex justify-end">
          <button type="button" onClick={dismiss} className="press h-7 rounded-lg bg-accent px-3 text-[12px] font-medium text-on-accent hover:opacity-90">
            {t.bundle.hintOk}
          </button>
        </div>
        {/* the arrow: points left at the + (beside it) or down at it (above it) */}
        {right ? (
          <span aria-hidden className="absolute -left-[7px] top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-b border-l border-line bg-surface" />
        ) : (
          <span aria-hidden className="absolute -bottom-[7px] h-3 w-3 rotate-45 border-b border-r border-line bg-surface" style={{ left: box.left + box.width / 2 - (style.left as number) - 6 }} />
        )}
      </div>
    </>
  );
}
