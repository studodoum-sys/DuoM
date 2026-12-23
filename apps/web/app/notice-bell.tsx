"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useI18n } from "@/app/i18n";
import { openNotices } from "@/app/notice-actions";
import { useMenu } from "@/app/use-menu";
import { ago } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";

// When the bell was last opened, in this browser only. Storage can be blocked: then every line stays new.
const KEY = "duom.notices-seen";
const lastSeen = () => {
  try {
    return Number(localStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
};

const never = () => () => {}; // read again on render, which opening the bell causes

type Loaded = Awaited<ReturnType<typeof openNotices>> | "failed" | null;

// Left of the account button: replies to the user's reviews and changes in the servers they watch.
export function NoticeBell({ times }: { times: number[] }) {
  const { t, lang } = useI18n();
  const n = t.notices;
  const { open, setOpen, box } = useMenu();
  const saved = useSyncExternalStore(never, lastSeen, () => Infinity);
  const [before, setBefore] = useState(0); // the time before this opening: which lines are new, and the count until it closes
  const left = times.filter((x) => x > (open ? before : saved)).length;
  const [got, setGot] = useState<Loaded>(null);

  const toggle = () => {
    setOpen(!open);
    if (open) return;
    setBefore(lastSeen());
    openNotices().then(
      (r) => {
        try {
          localStorage.setItem(KEY, String(Date.now()));
        } catch {}
        setGot(r);
      },
      () => setGot("failed"),
    );
  };

  return (
    <div ref={box} className="relative">
      <button
        aria-label={left ? fmt(n.openNew, { n: left }) : n.title}
        aria-expanded={open}
        onClick={toggle}
        className="press relative flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface"
      >
        {/* Lucide "bell" (ISC): https://lucide.dev/icons/bell */}
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10.268 21a2 2 0 0 0 3.464 0" />
          <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
        </svg>
        {left > 0 && <span aria-hidden className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold leading-none text-white ring-2 ring-bg">{left > 9 ? "9+" : left}</span>}
      </button>
      {open && (
        <section aria-label={n.title} className="fade-in absolute -right-11 top-11 z-50 max-h-[70vh] w-[min(20rem,calc(100vw-3rem))] overflow-y-auto rounded-card border border-line bg-bg p-1.5 shadow-xl shadow-black/20 md:right-0">
          <h2 className="px-3 py-2 text-[14px] font-semibold">{n.title}</h2>
          <div aria-live="polite">
            {got === null ? (
              <p className="px-3 pb-3 text-[13px] text-muted">{n.loading}</p>
            ) : got === "failed" ? (
              <p className="px-3 pb-3 text-[13px] text-muted">{n.failed}</p>
            ) : got.notices.length === 0 ? (
              <div className="space-y-1 px-3 pb-3 text-[13px] leading-5">
                <p>{n.empty}</p>
                <p className="text-muted">{got.watch ? n.emptyWatch : n.emptyReply}</p>
              </div>
            ) : (
              <ul>
                {got.notices.map((x) => (
                  <li key={`${x.kind}:${x.item}:${x.at.getTime()}`}>
                    <Link href={x.href} onClick={() => setOpen(false)} className="press block rounded-lg px-3 py-2.5 hover:bg-surface">
                      <span className="flex items-baseline gap-2">
                        <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{x.title}</span>
                        <span className="shrink-0 text-[12px] text-muted">{ago(x.at, lang)}</span>
                        {x.at.getTime() > before && <span className="sr-only">{n.unread}</span>}
                      </span>
                      <span className="block text-[13px] leading-5 text-muted">{x.kind === "major" || x.kind === "news" ? fmt(n[x.kind], { v: x.detail }) : n[x.kind]}</span>
                      {x.kind !== "major" && x.kind !== "news" && <span className="block truncate text-[12px] leading-5 text-muted">{x.detail}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
