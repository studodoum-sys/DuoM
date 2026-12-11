"use client";

import { useEffect, useState } from "react";
import { useBundle } from "./bundle-store";
import { useI18n } from "./i18n";

const SEEN = "duom.hint.bundle";

// One-time hint for first visitors: a small bubble over the first card's + button.
// Gone for good once dismissed or once something is added; skipped while the signed-in tour is open (it covers this).
export function BundleHint() {
  const items = useBundle();
  const { t } = useI18n();
  const [box, setBox] = useState<DOMRect | null>(null);

  const dismiss = () => {
    setBox(null);
    try {
      localStorage.setItem(SEEN, "1");
    } catch {}
  };

  useEffect(() => {
    if (items.length) return dismiss();
    let seen = true;
    try {
      seen = !!localStorage.getItem(SEEN);
    } catch {}
    if (seen) return;
    let el: HTMLElement | null = null;
    let io: IntersectionObserver | undefined;
    let visible = false;
    const place = () => setBox(el && visible ? el.getBoundingClientRect() : null);
    // After the list has settled; shown while the first card's + is on screen (on phones that can be after a scroll).
    const id = setTimeout(() => {
      if (document.querySelector("[data-tour-dialog]")) return;
      el = document.querySelector<HTMLElement>('[data-tour="bundle"]');
      if (!el) return;
      io = new IntersectionObserver(([e]) => ((visible = e.isIntersecting), place()), { rootMargin: "-80px 0px -90px 0px" });
      io.observe(el);
      addEventListener("scroll", place, { passive: true });
      addEventListener("resize", place);
    }, 1200);
    return () => (clearTimeout(id), io?.disconnect(), removeEventListener("scroll", place), removeEventListener("resize", place));
  }, [items.length]);

  if (!box) return null;
  const W = 260;
  return (
    <div
      role="status"
      className="fade-in fixed z-50 rounded-xl border border-line bg-surface p-3 text-[13px] leading-5 shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
      style={{ width: W, left: Math.min(Math.max(12, box.right - W + 6), innerWidth - W - 12), bottom: innerHeight - box.top + 10 }} // bottom, not a transform: the fade-in animation owns transform
    >
      <p>{t.bundle.hint}</p>
      <div className="mt-2 flex justify-end">
        <button type="button" onClick={dismiss} className="press h-7 rounded-lg bg-accent px-3 text-[12px] font-medium text-on-accent hover:opacity-90">
          {t.bundle.hintOk}
        </button>
      </div>
      {/* points down at the + */}
      <span aria-hidden className="absolute -bottom-[6px] right-4 h-3 w-3 rotate-45 border-b border-r border-line bg-surface" />
    </div>
  );
}
