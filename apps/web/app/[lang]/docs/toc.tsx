"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/app/i18n";

// "On this page": the section being read is lit, and a bar slides to it. On narrow screens, a chip strip, which
// stays under the header only if its wrapper has no box there ("contents lg:block", in a flex column).
export function DocsToc({ items }: { items: [id: string, label: string][] }) {
  const { t } = useI18n();
  const [active, setActive] = useState(items[0][0]);
  const list = useRef<HTMLUListElement>(null);
  const strip = useRef<HTMLElement>(null);
  const [bar, setBar] = useState({ top: 0, height: 0 });
  // The section asked for by a click or a #link stays lit until the reader scrolls: near the end of a page the last
  // sections cannot reach the top, so the scroll position alone would light the wrong one.
  const asked = useRef<string | null>(null);

  const open = (id: string) => {
    asked.current = id;
    setActive(id);
    // Shows where it is even when the page has no room left to move.
    const el = document.getElementById(id);
    const color = getComputedStyle(document.documentElement).getPropertyValue("--color-line");
    (el?.querySelector("header, h2, h3") ?? el)?.animate(
      [{ backgroundColor: color, boxShadow: `0 0 0 10px ${color}` }, { backgroundColor: "transparent", boxShadow: "0 0 0 10px transparent" }],
      { duration: 1400, easing: "ease-in" },
    );
  };

  useEffect(() => {
    // The active section is the last one whose top has passed the upper fifth of the screen.
    const pick = () => {
      if (asked.current) return setActive(asked.current);
      let current = items[0][0];
      for (const [id] of items) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < innerHeight * 0.25) current = id;
      }
      // At the very bottom, the last short sections never reach the line: light the last one.
      if (innerHeight + scrollY >= document.body.scrollHeight - 4) current = items.at(-1)![0];
      setActive(current);
    };
    const release = () => {
      asked.current = null;
    };
    asked.current = items.find(([id]) => `#${id}` === location.hash)?.[0] ?? null;
    const byHand = ["wheel", "touchmove", "pointerdown", "keydown"];
    byHand.forEach((e) => addEventListener(e, release, { passive: true }));
    // After the browser has jumped to a #section link, so the section opened from a link is the lit one.
    const first = requestAnimationFrame(pick);
    addEventListener("scroll", pick, { passive: true });
    return () => {
      cancelAnimationFrame(first);
      removeEventListener("scroll", pick);
      byHand.forEach((e) => removeEventListener(e, release));
    };
  }, [items]);

  useEffect(() => {
    const a = list.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (a) setBar({ top: a.offsetTop, height: a.offsetHeight });
    // Keep the chip in view in the mobile strip. Not scrollIntoView: the strip is sticky, so it took the page back to the top.
    const chip = strip.current?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (chip) strip.current?.scrollTo({ left: chip.offsetLeft - 24 });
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
                onClick={() => open(id)}
                aria-current={active === id ? "location" : undefined}
                className={`press block py-1 pl-4 ${active === id ? "text-fg" : "text-muted hover:text-fg"}`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <nav ref={strip} aria-label={t.common.onThisPage} className="sticky top-[101px] z-10 sm:top-[65px] -mx-6 overflow-x-auto [scrollbar-width:none] border-b border-line bg-bg/95 px-6 py-2 backdrop-blur lg:hidden">
        <ul className="flex gap-1.5 text-[13px]">
          {items.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={() => open(id)}
                data-chip={id}
                aria-current={active === id ? "location" : undefined}
                className="press chip"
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
