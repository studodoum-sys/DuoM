"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { useI18n } from "@/app/i18n";
import { finishTour } from "./tour-actions";

// First-visit tour, like Figma's: a bubble next to each part of the page, "1/5" and Next. Shown once per account
// (app/[lang]/page.tsx decides). A step whose target isn't on the page shows in the middle of the screen instead.
const TARGETS = [["search"], ["risk", "card"], ["card"], ["bundle", "card"], ["account"]];

export function Tour() {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(true);
  const [box, setBox] = useState<DOMRect | null>(null);
  const steps = t.tour.steps;

  useLayoutEffect(() => {
    if (!open) return;
    const el = TARGETS[step].map((k) => document.querySelector<HTMLElement>(`[data-tour="${k}"]`)).find(Boolean) ?? null;
    if (!el) return setBox(null);
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    const place = () => setBox(el.getBoundingClientRect());
    place();
    const id = setTimeout(place, 350); // after the smooth scroll
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => (clearTimeout(id), window.removeEventListener("resize", place), window.removeEventListener("scroll", place));
  }, [step, open]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && done();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  });

  if (!open) return null;
  const done = () => {
    setOpen(false);
    finishTour();
  };
  const last = step === steps.length - 1;
  const W = 320;
  // Below the target, or above it near the bottom of the screen; kept inside the window.
  const style: React.CSSProperties = box
    ? {
        left: Math.min(Math.max(12, box.left), window.innerWidth - W - 12),
        top: box.bottom + 200 > window.innerHeight ? Math.max(12, box.top - 12) : box.bottom + 12,
        transform: box.bottom + 200 > window.innerHeight ? "translateY(-100%)" : undefined,
      }
    : { left: "50%", top: "50%", transform: "translate(-50%, -50%)" };

  return (
    <>
      {box && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-[60] rounded-lg ring-2 ring-accent ring-offset-2 ring-offset-bg transition-all duration-200"
          style={{ left: box.left - 4, top: box.top - 4, width: box.width + 8, height: box.height + 8 }}
        />
      )}
      <div role="dialog" data-tour-dialog aria-label={steps[step].title} style={{ width: W, ...style }} className="fade-in fixed z-[61] rounded-xl border border-line bg-surface p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[15px] font-semibold">{steps[step].title}</h2>
          <button onClick={done} aria-label={t.tour.close} className="text-[18px] leading-none text-muted hover:text-fg">
            ×
          </button>
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{steps[step].body}</p>
        <div className="mt-4 flex items-center gap-2">
          <span className="text-[13px] text-muted">
            {step + 1}/{steps.length}
          </span>
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="press ml-auto h-8 rounded-lg border border-line px-3 text-[13px] text-muted hover:text-fg">
              {t.tour.back}
            </button>
          )}
          {last ? (
            <Link href="/account/keys" onClick={done} className={`press h-8 rounded-lg bg-accent px-3 text-[13px] font-medium leading-8 text-on-accent hover:opacity-90 ${step > 0 ? "" : "ml-auto"}`}>
              {t.tour.makeKey}
            </Link>
          ) : (
            <button onClick={() => setStep(step + 1)} className={`press h-8 rounded-lg bg-accent px-3 text-[13px] font-medium text-on-accent hover:opacity-90 ${step > 0 ? "" : "ml-auto"}`}>
              {t.tour.next}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
