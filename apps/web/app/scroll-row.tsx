"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/app/material-icon";

// A sideways row without the native scrollbar: arrow buttons appear on the side that has more.
export function ScrollRow({ children, prev, next }: { children: ReactNode; prev: string; next: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const measure = () => {
    const el = ref.current;
    if (el) setEdge({ start: el.scrollLeft < 12, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 12 }); // slack: snapping can leave a few pixels
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const go = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const btn = "absolute top-1/2 z-10 hidden size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-bg text-fg shadow-lg hover:bg-surface sm:grid";
  return (
    <div className="relative">
      <div ref={ref} onScroll={measure} className="-mx-1 flex snap-x scroll-px-1 gap-3 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      {!edge.start && (
        <button type="button" aria-label={prev} onClick={() => go(-1)} className={`${btn} -left-4`}>
          <Icon name="chevronLeft" size={22} />
        </button>
      )}
      {!edge.end && (
        <button type="button" aria-label={next} onClick={() => go(1)} className={`${btn} -right-4`}>
          <Icon name="chevronRight" size={22} />
        </button>
      )}
    </div>
  );
}
