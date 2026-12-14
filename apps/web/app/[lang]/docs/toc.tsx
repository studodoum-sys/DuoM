"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/app/i18n";

// "On this page": the section being read is lit, and a bar slides to it. On narrow screens, a chip strip.
export function DocsToc({ items }: { items: [id: string, label: string][] }) {
  const { t } = useI18n();
  const [active, setActive] = useState(items[0][0]);
  const list = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState({ top: 0, height: 0 });

  useEffect(() => {
    // The active section is the last one whose top has passed the upper fifth of the screen.
    const pick = () => {
      let current = items[0][0];
      for (const [id] of items) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < innerHeight * 0.25) current = id;
      }
      // At the very bottom, the last short sections never reach the line: light the last one.
      if (innerHeight + scrollY >= document.body.scrollHeight - 4) current = items.at(-1)![0];
      setActive(current);
    };
    // After the browser has jumped to a #section link, so the section opened from a link is the lit one.
    const first = requestAnimationFrame(pick);
    addEventListener("scroll", pick, { passive: true });
    return () => {
      cancelAnimationFrame(first);
      removeEventListener("scroll", pick);
    };
  }, [items]);

  useEffect(() => {
    const a = list.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (a) setBar({ top: a.offsetTop, height: a.offsetHeight });
    // Keep the chip in view in the mobile strip.
    document.querySelector(`[data-chip="${active}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  return (
    <>
      <nav aria-label={t.common.onThisPage} className="hidden lg:block">
        <p className="mb-3 text-[12px] font-medium uppercase tracking-wide text-muted">{t.common.onThisPage}</p>
        <ul ref={list} className="relative space-y-0.5 border-l border-line text-[13px]">
          <span
            aria-hidden
            className="absolute -left-px w-px bg-fg transition-[transform,height] duration-200 ease-out"
            style={{ transform: `translateY(${bar.top}px)`, height: bar.height }}
          />
          {items.map(([id, label]) => (
            <li key={id} data-id={id}>
              <a
                href={`#${id}`}
                aria-current={active === id ? "location" : undefined}
                className={`press block py-1 pl-4 ${active === id ? "text-fg" : "text-muted hover:text-fg"}`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label={t.common.onThisPage} className="sticky top-[101px] z-10 sm:top-[65px] -mx-6 overflow-x-auto border-b border-line bg-bg/95 px-6 py-2 backdrop-blur lg:hidden">
        <ul className="flex gap-1.5 text-[13px]">
          {items.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                data-chip={id}
                className={`press block whitespace-nowrap rounded-full border px-3 py-2 ${active === id ? "border-fg text-fg" : "border-line text-muted"}`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
