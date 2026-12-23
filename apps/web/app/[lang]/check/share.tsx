"use client";

import { useState } from "react";
import { useI18n } from "@/app/i18n";
import { Icon } from "@/app/material-icon";

// Under a result: the counts and this page's address, never a server's name. Phones open their share sheet, computers copy.
export function ShareResult({ text }: { text: string }) {
  const c = useI18n().t.check;
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${location.origin}${location.pathname}?from=share`;
    if (matchMedia("(pointer: coarse)").matches && "share" in navigator) return void navigator.share({ text, url }).catch(() => {}); // closed without sending
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
    } catch {
      window.prompt(c.share, `${text} ${url}`); // the browser refused: copy by hand
    }
  }
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" onClick={() => void share()} className="press btn btn-soft">
        <Icon name={copied ? "check" : "contentCopy"} size={16} />
        {c.share}
      </button>
      <p aria-live="polite" className="text-[13px] leading-5 text-muted">
        {copied ? c.shareCopied : c.shareNote}
      </p>
    </div>
  );
}
