"use client";

import Link from "next/link";
import { Icon } from "@/app/material-icon";
import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/app/i18n";
import { finishTour } from "./tour-actions";
import { SEEN } from "./bundle-hint";
import { setClient } from "./client-pref";
import { CLIENTS } from "@/lib/install-config";

// First-visit tour, like Figma's: a bubble next to each part of the page, "1/5" and Next. Shown once per account
// (app/[lang]/page.tsx decides). A step whose target isn't on the page shows in the middle of the screen instead.
const TARGETS = [["search"], ["risk", "card"], ["card"], ["bundle", "card"], ["account"]];

export function Tour() {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(true);
  const [box, setBox] = useState<DOMRect | null>(null);
  const steps = t.tour.steps;
  // Before the tour: which tool to install into, unless this browser already has one. Read after mount (localStorage).
  const [asking, setAsking] = useState(false);
  // Drawn into <body>: inside the page an animated parent becomes the box "fixed" is measured from.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    try {
      setAsking(!localStorage.getItem("duom.client"));
    } catch {}
  }, []);

  useLayoutEffect(() => {
    if (!open || asking) return;
    const el = TARGETS[step].map((k) => document.querySelector<HTMLElement>(`[data-tour="${k}"]`)).find(Boolean) ?? null;
    if (!el) return setBox(null);
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    const place = () => setBox(el.getBoundingClientRect());
    place();
    const id = setTimeout(place, 350); // after the smooth scroll
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => (clearTimeout(id), window.removeEventListener("resize", place), window.removeEventListener("scroll", place));
  }, [step, open, asking]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && done();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  });

  if (!open || !mounted) return null;
  const done = () => {
    setOpen(false);
    try {
      localStorage.setItem(SEEN, "1"); // step 4 was that hint
    } catch {}
    finishTour();
  };
  if (asking)
    return createPortal(
      <>
      {/* The page stays visible but out of focus; a click on it is the same as "later". */}
      <div aria-hidden onClick={() => setAsking(false)} className="fixed inset-0 z-[60] bg-bg/60 backdrop-blur-md" />
      <div role="dialog" data-tour-dialog aria-modal="true" aria-label={t.tour.pickTitle} className="fade-in fixed left-1/2 top-1/2 z-[61] w-[min(460px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-surface p-6 shadow-2xl">
        <h2 className="text-[18px] font-semibold">{t.tour.pickTitle}</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{t.tour.pickBody}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {CLIENTS.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setClient(c.id);
                setAsking(false);
              }}
              className="press btn btn-soft gap-2"
            >
              {/* One-colour logo (public/clients, from Lobe Icons and Simple Icons), painted in the text colour. */}
              <span aria-hidden className="size-4 shrink-0 bg-current" style={{ mask: `url(/clients/${c.id}.svg) center / contain no-repeat` }} />
              {c.label}
            </button>
          ))}
        </div>
        <button onClick={() => setAsking(false)} className="mt-4 text-[13px] text-muted hover:text-fg">
          {t.tour.pickLater}
        </button>
      </div>
      </>,
      document.body,
    );
  const last = step === steps.length - 1;
  const W = 320;
  // Below the target, or above it near the bottom of the screen; kept inside the window.
  const style: React.CSSProperties = box
    ? {
        left: Math.min(Math.max(12, box.left), window.innerWidth - W - 12),
        top: box.bottom + 200 > window.innerHeight ? Math.max(12, box.top - 20) : box.bottom + 20,
        transform: box.bottom + 200 > window.innerHeight ? "translateY(-100%)" : undefined,
      }
    : { left: "50%", top: "50%", transform: "translate(-50%, -50%)" };

  return createPortal(
    <>
      {/* One light on a dimmed page: it closes in on the first part and then moves from part to part. */}
      {box ? (
        <div aria-hidden className="moves tour-light pointer-events-none fixed z-[60]" style={{ left: box.left - 8, top: box.top - 8, width: box.width + 16, height: box.height + 16 }} />
      ) : (
        <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] bg-black/65" />
      )}
      <div role="dialog" data-tour-dialog aria-label={steps[step].title} style={{ width: W, ...style }} className="moves tour-bubble fixed z-[61] rounded-2xl bg-surface p-5 shadow-2xl">
        <div key={step} className="fade-in">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[15px] font-semibold">{steps[step].title}</h2>
          <button onClick={done} aria-label={t.tour.close} className="-m-1 p-1 text-muted hover:text-fg">
            <Icon name="close" size={18} />
          </button>
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{steps[step].body}</p>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <span className="text-[13px] text-muted">
            {step + 1}/{steps.length}
          </span>
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="press btn btn-sm btn-quiet ml-auto">
              {t.tour.back}
            </button>
          )}
          {last ? (
            <Link href="/account/servers" onClick={done} className={`press btn btn-sm btn-main ${step > 0 ? "" : "ml-auto"}`}>
              {t.tour.addServers}
            </Link>
          ) : (
            <button onClick={() => setStep(step + 1)} className={`press btn btn-sm btn-main ${step > 0 ? "" : "ml-auto"}`}>
              {t.tour.next}
            </button>
          )}
        </div>
      </div>
    </>,
    document.body,
  );
}
