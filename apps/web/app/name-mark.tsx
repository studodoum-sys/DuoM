"use client";

import { Icon } from "@/app/material-icon";
import { useMenu } from "./use-menu";

// Near the edge of a phone the words move in, so none are cut off.
const keepInside = (e: HTMLSpanElement | null) => {
  if (!e) return;
  const { left, right } = e.getBoundingClientRect();
  e.style.marginLeft = `${Math.max(12 - left, Math.min(0, document.documentElement.clientWidth - 12 - right))}px`;
};

const ICONS = { beta: "checkCircle", reviewer: "stars", admin: "shieldCheck" } as const;

// After a name: a quiet round check for a beta user, like a verified channel, a round star for someone who wrote many reviews,
// a bright shield for DuoM's own admins.
// "Official" servers have the seal. A press, or the mouse over it, says what it means.
export function NameMark({ kind, label }: { kind: keyof typeof ICONS; label: string }) {
  const { open, setOpen, box } = useMenu();
  return (
    <div
      ref={box}
      className={`relative flex shrink-0 self-center ${kind === "admin" ? "text-fg" : "text-muted"}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
    >
      <button type="button" aria-label={label} onClick={() => setOpen(true)} className="-m-1.5 p-1.5 transition-colors hover:text-fg">
        <Icon name={ICONS[kind]} size={15} />
      </button>
      {open && (
        <span
          ref={keepInside}
          aria-hidden
          className="fade-in absolute left-1/2 top-full z-10 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[12px] font-normal text-fg shadow-[0_6px_20px_rgba(0,0,0,0.35)]"
        >
          {label}
        </span>
      )}
    </div>
  );
}
