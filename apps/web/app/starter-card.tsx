"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { itemHref } from "@/lib/catalog-params";
import { duomAdd } from "@/lib/item-install";
import { CopyButton } from "./code";
import { useI18n } from "./i18n";
import { ServerIcon } from "./server-card";

type Item = { name: string; title: string; icon: string | null; type: string };

const STORE = "duom.starterHidden";
const EVENT = "duom-starter"; // "storage" fires only in other tabs
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
};

// The home page's "start here" strip: what the starter stack is, and the one command that installs it.
// Kept to one row on desktop so the catalog stays on the first screen; the details live on the stack page.
export function StarterCard({ name, members }: { name: string; members: Item[] }) {
  const { t } = useI18n();
  const hidden = useSyncExternalStore(subscribe, () => localStorage.getItem(STORE) === "1", () => false);
  if (hidden) return null;

  const close = (
    <button
      type="button"
      aria-label={t.starter.hide}
      title={t.starter.hide}
      onClick={() => {
        localStorage.setItem(STORE, "1");
        window.dispatchEvent(new Event(EVENT));
      }}
      className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-line hover:text-fg"
    >
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d="M4 4l8 8M12 4l-8 8" />
      </svg>
    </button>
  );

  const more = (
    <Link href={itemHref(name, "stack")} className="shrink-0 text-[13px] font-medium hover:underline">
      {t.starter.more}
    </Link>
  );
  const command = duomAdd(name);

  // Phone: [icons ... details x] / title + lead / command. Desktop: one row.
  return (
    <section className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5 rounded-card border border-line bg-surface px-4 py-3 md:flex">
      <ul className="flex shrink-0 -space-x-1" aria-label={members.map((m) => m.title).join(", ")}>
        {members.map((m) => (
          <li key={m.name} title={m.title} className="rounded-[10px] ring-2 ring-surface">
            <ServerIcon icon={m.icon} name={m.name} title={m.title} size={26} />
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 md:hidden">
        {more}
        {close}
      </div>
      <div className="col-span-2 min-w-0 md:shrink-0">
        <h2 className="text-[14px] font-semibold leading-5 md:text-[15px]">{t.starter.title}</h2>
        <p className="text-[12px] leading-5 text-muted">{t.starter.lead}</p>
      </div>
      <div className="col-span-2 flex min-w-0 flex-1 items-center rounded-card border border-line bg-bg pr-1">
        <pre className="min-w-0 flex-1 overflow-x-auto px-3 py-2.5 font-mono text-[11px] leading-5 sm:text-[12px]">{command}</pre>
        <CopyButton text={command} />
      </div>
      <div className="hidden items-center gap-3 md:flex">
        {more}
        {close}
      </div>
    </section>
  );
}
