"use client";

import { useId, useState } from "react";
import { CLIENTS } from "@/lib/install-config";
import { CLIENT_TARGETS } from "@/lib/item-install";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { saveBundle, useBundle } from "./bundle-store";
import { setClient, useClient } from "./client-pref";
import { Code } from "./code";
import { useI18n } from "./i18n";

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 transition-transform ${open ? "" : "rotate-180"}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 6l4 4 4-4" />
  </svg>
);

// The bundle tray: hidden while nothing is picked, then a small bar at the bottom of every page.
// Opened, it lists the picks and gives one install command. Not a modal: the page stays usable behind it.
export function BundleTray() {
  const items = useBundle();
  const client = useClient();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const panel = useId();
  if (!items.length) return null;

  const target = CLIENT_TARGETS[client];
  const skipped = items.filter((r) => (r.type === "skill" && !target?.skills) || (r.type === "rule" && !target?.rules));
  const high = items.filter((r) => r.level === "high");
  const command = `npx @duom/cli@1.3 add ${items.map((r) => r.name).join(" ")} --client ${client}`;

  return (
    <>
      {/* Room at the end of the page so the bar never covers the last row or the footer. */}
      <div className="h-20" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="w-full max-w-2xl rounded-card border border-line bg-surface shadow-[0_8px_32px_rgba(0,0,0,0.35)]">
          {open && (
            <div id={panel} className="max-h-[60vh] space-y-4 overflow-y-auto border-b border-line p-4">
              <ul className="flex flex-wrap gap-2">
                {items.map((r) => (
                  <li key={r.name} className="flex h-8 items-center gap-1.5 rounded-full border border-line pl-3 pr-1 text-[13px]">
                    <span className="max-w-[14rem] truncate">{r.title}</span>
                    {r.level === "high" && <span className="text-[11px] font-semibold text-sev-high">{t.bundle.highShort}</span>}
                    <button
                      type="button"
                      onClick={() => saveBundle(items.filter((x) => x.name !== r.name))}
                      aria-label={fmt(t.bundle.removeAria, { title: r.title })}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-muted hover:bg-bg hover:text-fg"
                    >
                      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                        <path d="M4 4l8 8M12 4l-8 8" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
              {high.length > 0 && (
                <p role="note" className="rounded-xl border border-sev-high/40 px-3 py-2 text-[13px] text-sev-high">
                  {fmt(t.bundle.high, { list: high.map((r) => r.title).join(", ") })}
                </p>
              )}
              <label className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-muted">{t.install.installFor}</span>
                <select value={client} onChange={(e) => setClient(e.target.value)} className="h-9 rounded-full border border-line bg-bg px-3 text-[14px] text-fg">
                  {CLIENTS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <Code text={command} wrap />
              <ul className="space-y-1 text-[12px] text-muted">
                <li>{t.bundle.how}</li>
                {items.some((r) => r.type !== "mcp") && (
                  <li>
                    {rich(t.bundle.keyNote, {
                      link: (
                        <a href="/account/keys" className="text-fg underline">
                          {t.bundle.keyLink}
                        </a>
                      ),
                    })}
                  </li>
                )}
                {skipped.length > 0 && <li>{fmt(t.bundle.skipNote, { client: CLIENTS.find((c) => c.id === client)!.label, list: skipped.map((r) => r.title).join(", ") })}</li>}
              </ul>
              <button type="button" onClick={() => saveBundle([])} className="text-[13px] text-muted underline hover:text-fg">
                {t.bundle.clear}
              </button>
            </div>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panel}
            onClick={() => setOpen(!open)}
            className="flex h-12 w-full items-center justify-between gap-3 px-4 text-[14px]"
          >
            <span aria-live="polite" className="font-medium">
              {fmt(t.bundle.count, { n: items.length })}
              {high.length > 0 && <span className="ml-2 text-[12px] font-semibold text-sev-high">{fmt(t.bundle.highCount, { n: high.length })}</span>}
            </span>
            <span className="flex items-center gap-1.5 text-muted">
              {open ? t.bundle.hide : t.bundle.show}
              <Chevron open={open} />
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
