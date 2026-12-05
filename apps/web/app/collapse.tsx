"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "./i18n";

// Shows at most `max` px of its children; a "Show more" button appears only when there is more.
export function Collapse({ max = 600, children }: { max?: number; children: React.ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(false);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setTall(el.scrollHeight > max + 40);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el.firstElementChild ?? el);
    return () => ro.disconnect();
  }, [max]);
  return (
    <div>
      <div
        ref={ref}
        style={!open ? { maxHeight: max } : undefined}
        className={`relative overflow-hidden ${tall && !open ? "[mask-image:linear-gradient(to_bottom,#000_80%,transparent)]" : ""}`}
      >
        {children}
      </div>
      {tall && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="press mt-3 rounded-full border border-line px-4 py-1.5 text-[13px] hover:border-muted">
          {open ? t.item.readLess : t.item.readMore}
        </button>
      )}
    </div>
  );
}
