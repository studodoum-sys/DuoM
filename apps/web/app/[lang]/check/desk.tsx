"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { z } from "zod";
import { inputCls } from "@/app/field";
import { useI18n } from "@/app/i18n";
import { Icon } from "@/app/material-icon";
import { ServerIcon } from "@/app/server-card";
import { WatchAll, WatchFromUrl } from "@/app/watch-button";
import { readable, type Checked } from "@/lib/check-config";
import { countStep } from "@/app/step";
import { observeResult, startCheck } from "@/lib/check-progress";
import { catalogQuery, matchesName } from "@/lib/check-search";
import { summary } from "@/lib/check-summary";
import { fmt } from "@/lib/i18n/config";
import { isMalware, reported } from "@/lib/malware";
import { CONTACT_EMAIL } from "@/lib/site";
import { Checker, useChecker } from "./checker";
import { PinVersions } from "./pin";
import { Report, type ReportRow } from "./report";
import { ShareResult } from "./share";

const Pick = z.object({ name: z.string(), title: z.string(), icon: z.string().nullable() });
const Hits = z.object({ servers: z.array(Pick.extend({ ownerName: z.string().nullable() })) });
const Detail = z.object({
  title: z.string(),
  icon: z.string().nullable(),
  version: z.string().nullable(),
  url: z.string(),
  signals: z.array(z.object({ severity: z.enum(["info", "low", "medium", "high"]), message: z.string(), evidence: z.string() })),
});
type Pick = z.infer<typeof Pick>;
type Hit = z.infer<typeof Hits>["servers"][number];
type Detail = z.infer<typeof Detail>;
type Answer = Detail | "unlisted" | "failed"; // "unlisted": DuoM answered that it doesn't know the name. "failed": no answer

// What `duom audit` said about three entries of one config on 2026-12-16 (also on the home page).
const EXAMPLE: ReportRow[] = [
  { key: "linear", title: "linear", sub: "mcp-remote@0.1.15", signals: [{ severity: "high", message: "mcp-remote, which connects to this server, has known security vulnerabilities in the version you run", evidence: "CVE-2025-6514" }] },
  { key: "github", title: "github", sub: "GITHUB_TOKEN", signals: [{ severity: "medium", message: "A key is written in plain text in this file", evidence: "GITHUB_TOKEN" }] },
  { key: "playwright", title: "playwright", sub: "@playwright/mcp@latest", signals: [{ severity: "info", message: "No version pinned: it runs whatever release is newest each time it starts", evidence: "@playwright/mcp@latest" }] },
];
const MALWARE_EXAMPLE: ReportRow[] = [
  { key: "zotero", title: "zotero", sub: "zotero-mcp-server==0.18.1", signals: [{ severity: "high", message: "The version you run was reported as malware", evidence: "0.18.1: MAL-2026-21771" }] },
  EXAMPLE[2],
];
const narrow = () => matchMedia("(max-width: 1023px)").matches; // one column: the report is under the form
const path = (name: string) => name.split("/").map(encodeURIComponent).join("/");

// Two ways in on the left (picking names comes first: most visitors never paste a config), the answer on the right.
// A pick is looked up at once: only its name is sent. On /malware pasting comes first (a name has no version) and the answer
// is about reported versions.
export function CheckDesk({ popular, malware = false, children }: { popular: Promise<Pick[]>; malware?: boolean; children: React.ReactNode }) {
  const { t } = useI18n();
  const c = t.check;
  const [tab, setTab] = useState<"pick" | "paste">(malware ? "paste" : "pick");
  const [picked, setPicked] = useState<(Pick & { progress: ReturnType<typeof startCheck> })[]>([]); // newest first, so its answer is at the top
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [retrying, setRetrying] = useState(false);
  const [pasted, setPasted] = useState<Checked[] | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // To the answer: under the form on phones, and its top can be out of sight beside a long form.
  const jump = () =>
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: narrow() ? "start" : "nearest" });
    });

  const form = useChecker((r) => {
    setPasted(r);
    if (r) jump();
  });

  function add(p: Pick) {
    if (picked.some((x) => x.name === p.name)) return;
    const entry = { ...p, progress: startCheck(countStep) };
    setPicked((now) => [entry, ...now]);
    void lookup(p);
  }
  async function lookup(p: Pick) {
    if (answers[p.name] && answers[p.name] !== "failed") return;
    const r = await fetch(`/api/v1/servers/${path(p.name)}`).catch(() => null);
    const d = Detail.safeParse(r?.ok ? await r.json().catch(() => null) : null);
    setAnswers((now) => ({ ...now, [p.name]: d.success ? d.data : r?.status === 404 ? "unlisted" : "failed" }));
  }
  // "Check my config" on a server's page links to /check#paste: straight to the field, ready to paste into.
  const { field } = form;
  useEffect(() => {
    if (location.hash !== "#paste") return;
    const id = requestAnimationFrame(() => {
      scrollTo({ top: 0, behavior: "instant" }); // after a # that names no element, Next.js keeps the old scroll position
      flushSync(() => setTab("paste"));
      if (!narrow()) field.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, [field]);
  const remove = (name: string) => setPicked((now) => now.filter((x) => x.name !== name));
  const failedPicks = picked.filter((p) => answers[p.name] === "failed");
  async function retryPicks() {
    setRetrying(true);
    try {
      await Promise.all(failedPicks.map(lookup));
    } finally {
      setRetrying(false);
    }
  }
  const retry = tab === "pick" ? (failedPicks.length ? retryPicks : null) : form.retry;
  const pending = tab === "pick" ? retrying : form.busy;

  // What the row says under its signals: what the answer is about, or why there is none.
  const noteOf = ({ signals, state, basis, missed }: Checked) => {
    if (isMalware(signals)) return c.malFix;
    if (state === "failed") return c.failed;
    if (missed) return fmt(c.missed, { v: missed });
    if (!basis) return state === "unlisted" ? c.unlisted : undefined;
    return fmt(state === "unlisted" ? (basis.pinned ? c.unlistedPinned : c.unlistedNewest) : basis.pinned ? c.basisPinned : c.basisLatest, { v: basis.version });
  };
  const rows: (ReportRow & { checked: Checked["checked"]; basis?: Checked["basis"] })[] | null =
    tab === "pick"
      ? picked.length
        ? picked.map((p) => {
            const a = answers[p.name];
            const base = { key: p.name, title: p.title, icon: p.icon, onRemove: () => remove(p.name) };
            if (!a) return { ...base, busy: true, checked: "none", signals: [] };
            const past = reported({ name: p.name }); // known here, whatever DuoM answers
            if (a === "failed" || a === "unlisted") return { ...base, checked: "none", signals: past, note: c[a] };
            return { ...base, title: a.title, icon: a.icon, checked: "full", signals: [...a.signals.filter((s) => s.severity === "high"), ...past, ...a.signals.filter((s) => s.severity !== "high")], sub: a.version ?? undefined, href: a.url.replace(/^https?:\/\/[^/]+/, "") };
          })
        : null
      : (pasted?.map((r, i) => ({
          key: `${i}:${r.name}`,
          title: r.name,
          href: r.href,
          sub: r.runs,
          checked: r.checked,
          basis: r.basis,
          signals: r.signals,
          note: noteOf(r),
        })) ?? null);
  const found = rows?.every((r) => !r.busy) ? summary(rows, t, malware) : null; // null: still looking
  const looked = !!rows?.some((r) => r.checked !== "none");
  const ready = !!found && looked;
  useEffect(() => {
    if (!ready || !heading.current) return;
    if (tab === "paste") return form.progress ? observeResult(heading.current, form.progress.seen) : undefined;
    return observeResult(heading.current, () => {
      for (const p of picked) if (typeof answers[p.name] === "object") p.progress.seen();
    });
  }, [ready, tab, form.progress, picked, answers]);

  const watchable = tab === "pick" ? picked.map((p) => p.name).filter((name) => typeof answers[name] === "object") : (pasted?.flatMap((r) => (r.watch ? [r.watch] : [])) ?? []);

  return (
    <div className="grid gap-x-12 gap-y-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-x-16">
      <div className="min-w-0">
        {children}
        <div role="tablist" className="mb-6 mt-8 flex gap-6 border-b border-line">
          {(["pick", "paste"] as const).map((k) => (
            <button
              key={k}
              role="tab"
              type="button"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={`press relative pb-3 pt-2 text-[15px] transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-fg after:transition-transform ${tab === k ? "font-semibold text-fg after:scale-x-100" : "text-muted after:scale-x-0 hover:text-fg"}`}
            >
              {k === "pick" ? c.pickTab : c.pasteTab}
            </button>
          ))}
        </div>
        <WatchFromUrl />
        {tab === "pick" ? (
          <>
            <Search
              onPick={(p) => {
                add(p);
                if (narrow()) jump(); // beside the report, the cursor stays in the field for the next name
              }}
              onCommand={(text) => {
                setTab("paste");
                void form.run(text);
              }}
            />
            <h2 className="mb-3 mt-6 text-[13px] text-muted">{c.pickPopular}</h2>
            <Suspense fallback={<ul className={tiles}>{Array.from({ length: 9 }, (_, i) => <li key={i} className="h-14 rounded-card bg-surface max-sm:last:hidden" />)}</ul>}>
              <Tiles popular={popular} on={(n) => picked.some((p) => p.name === n)} toggle={(p) => (picked.some((x) => x.name === p.name) ? remove(p.name) : add(p))} />
            </Suspense>
            {picked.length > 0 && (
              <button type="button" onClick={jump} className="press btn btn-lg btn-main sticky bottom-4 z-10 mt-4 w-full lg:hidden">
                {fmt(c.seeReport, { n: picked.length })}
              </button>
            )}
            <p className="mt-4 text-pretty text-[13px] leading-5 text-muted">{c.pickPrivacy}</p>
          </>
        ) : (
          <Checker form={form} page={malware ? "/check" : undefined} />
        )}
      </div>
      {rows ? (
        <Report rows={rows} heading={heading} howPage={malware ? "" : undefined} title={found?.title ?? c.report} foot={
            <>
              {`${t.signals.noteMcp}${tab === "pick" && (looked || !found) ? ` ${c.pickBasis}` : ""}`}
              {found && looked && (
                <Link href="/connect" prefetch={false} className="mt-3 block w-fit pointer-coarse:py-2 text-[14px] text-fg underline decoration-line underline-offset-2 hover:decoration-fg">
                  {t.connect.link}
                </Link>
              )}
              {/* The address is the link: many computers have no mail app to open it with, and it can be copied. */}
              {found && (
                <span className="mt-3 block">
                  {c.wrong} <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("DuoM check")}`} className="whitespace-nowrap underline underline-offset-2 hover:text-fg">{CONTACT_EMAIL}</a>
                </span>
              )}
            </>
          }>
          {found?.rest && <p className="mt-1 text-balance text-[14px] text-muted">{found.rest}</p>}
          {found && retry && (
            <button type="button" className="press btn btn-soft btn-sm mt-3 self-start" disabled={pending} onClick={retry}>
              {pending ? c.looking : c.retryFailed}
            </button>
          )}
          {tab === "paste" && pasted && <PinVersions checked={pasted} source={form.source} />}
          {found && (
            <div className="mt-4 flex flex-wrap items-center gap-2 empty:hidden">
              {looked && <WatchAll key={rows.map((r) => r.key).join()} names={watchable} />}
              {found.share && !(tab === "paste" && form.example) && <ShareResult text={found.share} />}
            </div>
          )}
        </Report>
      ) : (
        <Report rows={malware ? MALWARE_EXAMPLE : EXAMPLE} title={c.reportExample} foot={tab === "pick" ? c.reportEmpty : c.sentEmpty} />
      )}
    </div>
  );
}

const tiles = "grid grid-cols-2 gap-2 sm:grid-cols-3";

function Tiles({ popular, on, toggle }: { popular: Promise<Pick[]>; on: (name: string) => boolean; toggle: (p: Pick) => void }) {
  return (
    <ul className={tiles}>
      {use(popular).map((p) => (
        <li key={p.name} className="max-sm:last:hidden">
          <button type="button" aria-pressed={on(p.name)} onClick={() => toggle(p)} className="press flex h-14 w-full items-center gap-2.5 rounded-card bg-surface px-2.5 text-left hover:bg-line aria-pressed:bg-line">
            <ServerIcon icon={p.icon} name={p.name} title={p.title} size={32} />
            <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{p.title.replace(/ MCP( Server)?$/, "")}</span>
            {on(p.name) && <Icon name="check" size={18} className="pop shrink-0" />}
          </button>
        </li>
      ))}
    </ul>
  );
}

// A name to look for; an install command or a config pasted here goes to the other tab, already being checked.
function Search({ onPick, onCommand }: { onPick: (p: Pick) => void; onCommand: (text: string) => void }) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ word: string; servers: Hit[] } | null>(null);
  const word = catalogQuery(q);
  const hits = results?.word === word ? results.servers.filter((h) => matchesName(q, h)).slice(0, 6) : [];
  useEffect(() => {
    if (!word) return;
    const ctl = new AbortController();
    const id = setTimeout(async () => {
      const r = await fetch(`/api/v1/servers?q=${encodeURIComponent(word)}`, { signal: ctl.signal }).catch(() => null);
      const p = Hits.safeParse(r?.ok ? await r.json().catch(() => null) : null);
      if (p.success && !ctl.signal.aborted) setResults({ word, servers: p.data.servers });
    }, 200);
    return () => {
      clearTimeout(id);
      ctl.abort();
    };
  }, [word]);
  const pick = (h: Hit) => {
    onPick(h);
    setQ("");
    setResults(null);
  };
  return (
    <div className="relative">
      <Icon name="search" size={20} className="pointer-events-none absolute left-4 top-3.5 text-muted" />
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          if (catalogQuery(e.target.value) !== word) setResults(null);
        }}
        onPaste={(e) => {
          const text = e.clipboardData.getData("text");
          if (!readable(text)) return;
          e.preventDefault();
          onCommand(text);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setResults(null);
          if (e.key === "Enter" && readable(q)) onCommand(q);
          else if (e.key === "Enter" && hits[0]) {
            e.preventDefault();
            pick(hits[0]);
          }
        }}
        autoComplete="off"
        role="combobox"
        aria-label={t.check.pickLabel}
        aria-expanded={hits.length > 0}
        aria-controls="pick-list"
        placeholder={t.check.pickPlaceholder}
        className={`${inputCls} h-12 pl-12`}
      />
      {hits.length > 0 && (
        <ul id="pick-list" role="listbox" className="pop absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-card border border-line bg-surface p-1 shadow-lg">
          {hits.map((h) => (
            <li key={h.name} role="option" aria-selected={false}>
              <button type="button" onClick={() => pick(h)} className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left hover:bg-line">
                <ServerIcon icon={h.icon} name={h.name} title={h.title} size={32} />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium">{h.title}</span>
                  <span className="block truncate text-[12px] text-muted">{h.ownerName ?? h.name}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
