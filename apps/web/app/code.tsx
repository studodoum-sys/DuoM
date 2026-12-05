"use client";

import { useRef, useState } from "react";
import { useI18n } from "./i18n";

const icon = "h-3.5 w-3.5";
const CopyIcon = () => (
  <svg className={icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
    <path d="M10.5 5.5v-2A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h2" />
  </svg>
);
const CheckIcon = () => (
  <svg className={`${icon} pop`} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Copy button. The clipboard API is missing on plain-http pages (a LAN address, for example): then the text is
// selected so Ctrl+C still works, and the button says so.
// `text` may be a function: read at click time, for blocks whose text is only known once rendered.
export function CopyButton({ text, target, beforeCopy, className = "" }: { text: string | (() => string); target?: React.RefObject<HTMLElement | null>; beforeCopy?: () => boolean; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "manual">("idle");
  const { t } = useI18n();
  return (
    <button
      type="button"
      className={`press inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-surface hover:text-fg ${className}`}
      onClick={async () => {
        if (beforeCopy && !beforeCopy()) return;
        try {
          await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
          setState("done");
        } catch {
          if (target?.current) getSelection()?.selectAllChildren(target.current);
          setState("manual");
        }
        setTimeout(() => setState("idle"), 1800);
      }}
    >
      {state === "done" ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite">{state === "done" ? t.common.copied : state === "manual" ? t.common.pressCtrlC : t.common.copy}</span>
    </button>
  );
}

// A code block with a label bar and a copy button. `wrap`: long lines wrap instead of scrolling sideways.
export function Code({ text, label, beforeCopy, wrap = false }: { text: string; label?: string; beforeCopy?: () => boolean; wrap?: boolean }) {
  const ref = useRef<HTMLPreElement>(null);
  const pre = `p-3 font-mono text-[12px] leading-5 ${wrap ? "whitespace-pre-wrap break-words" : "overflow-x-auto"}`;
  // No label: no header bar, the copy button sits in the corner and long lines keep clear of it.
  if (!label)
    return (
      <div className="relative rounded-card border border-line bg-bg">
        <pre ref={ref} className={`${pre} pr-24`}>
          {text}
        </pre>
        <CopyButton text={text} target={ref} beforeCopy={beforeCopy} className="absolute right-1.5 top-1.5" />
      </div>
    );
  return (
    <div className="overflow-hidden rounded-card border border-line bg-bg">
      <div className="flex items-center justify-between gap-3 border-b border-line py-1 pl-3 pr-1 text-[12px] text-muted">
        <span className="truncate">{label}</span>
        <CopyButton text={text} target={ref} beforeCopy={beforeCopy} />
      </div>
      <pre ref={ref} className={pre}>
        {text}
      </pre>
    </div>
  );
}
