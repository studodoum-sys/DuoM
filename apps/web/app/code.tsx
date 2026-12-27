"use client";

import { useRef, useState } from "react";
import { useI18n } from "./i18n";
import { Icon } from "@/app/material-icon";

const CopyIcon = () => <Icon name="contentCopy" size={15} />;
const CheckIcon = () => <Icon name="check" size={15} className="pop" />;

// Copy button. The clipboard API is missing on plain-http pages (a LAN address, for example): then the text is
// selected so Ctrl+C still works, and the button says so.
// `text` may be a function: read at click time, for blocks whose text is only known once rendered.
export function CopyButton({ text, target, beforeCopy, afterCopy, className = "" }: { text: string | (() => string); target?: React.RefObject<HTMLElement | null>; beforeCopy?: () => boolean; afterCopy?: () => void; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "manual">("idle");
  const { t } = useI18n();
  return (
    <button
      type="button"
      className={`press inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 pointer-coarse:py-2 text-[12px] text-muted hover:bg-surface hover:text-fg ${className}`}
      onClick={async () => {
        if (beforeCopy && !beforeCopy()) return;
        try {
          await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
          setState("done");
          afterCopy?.();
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
export function Code({ text, label, beforeCopy, afterCopy, wrap = false }: { text: string; label?: string; beforeCopy?: () => boolean; afterCopy?: () => void; wrap?: boolean }) {
  const ref = useRef<HTMLPreElement>(null);
  const pre = `p-3 font-mono text-[12px] leading-5 ${wrap ? "whitespace-pre-wrap break-words" : "overflow-x-auto"}`;
  // No label: no header bar, the copy button sits in the corner and long lines keep clear of it.
  if (!label)
    return (
      <div className="code-box relative rounded-card border border-line bg-bg">
        <pre ref={ref} className={`${pre} pr-24`}>
          {text}
        </pre>
        <CopyButton text={text} target={ref} beforeCopy={beforeCopy} afterCopy={afterCopy} className="absolute right-1.5 top-1.5" />
      </div>
    );
  return (
    <div className="code-box overflow-hidden rounded-card border border-line bg-bg">
      <div className="flex items-center justify-between gap-3 border-b border-line py-1 pl-3 pr-1 text-[12px] text-muted">
        <span className="min-w-0 wrap-anywhere">{label}</span>
        <CopyButton text={text} target={ref} beforeCopy={beforeCopy} afterCopy={afterCopy} />
      </div>
      <pre ref={ref} className={pre}>
        {text}
      </pre>
    </div>
  );
}
