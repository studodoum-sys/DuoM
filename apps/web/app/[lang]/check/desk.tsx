"use client";

import Link from "next/link";
import { Suspense, use, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { z } from "zod";
import { Code } from "@/app/code";
import { useI18n } from "@/app/i18n";
import { Search, Tile, tiles, type Pick } from "@/app/server-picker";
import { WatchAll, WatchFromUrl } from "@/app/watch-button";
import { type Checked } from "@/lib/check-config";
import { countStep } from "@/app/step";
import { observeResult, startCheck } from "@/lib/check-progress";
import { summary } from "@/lib/check-summary";
import { fmt } from "@/lib/i18n/config";
import { isMalware, reported } from "@/lib/malware";
import type { Why } from "@/lib/connect";
import type { ConnectText } from "@/lib/connect-text";
import { CONTACT_EMAIL } from "@/lib/site";
import { Checker, useChecker } from "./checker";
import { PinVersions } from "./pin";
import { Report, type ReportRow } from "./report";
import { ShareResult } from "./share";
import { WhyNot } from "./why";

const Detail = z.object({
  title: z.string(),
  icon: z.string().nullable(),
  version: z.string().nullable(),
  url: z.string(),
  runs: z.array(z.string()),
  signals: z.array(z.object({ severity: z.enum(["info", "low", "medium", "high"]), message: z.string(), evidence: z.string() })),
});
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
const WHY_EXAMPLE: Why = {
  asked: true,
  problem: null,
  states: { filesystem: { id: "closed" }, github: { id: "login" } },
  causes: [{ id: "blank", server: "filesystem", v: "<allowed_directory>", sure: true, fixed: false }],
  fixed: null,
};
const narrow = () => matchMedia("(max-width: 1023px)").matches; // one column: the report is under the form
const path = (name: string) => name.split("/").map(encodeURIComponent).join("/");

// Two ways in on the left (picking names comes first: most visitors never paste a config), the answer on the right.
// A pick is looked up at once: only its name is sent. On /malware pasting comes first (a name has no version) and the answer
// is about reported versions. connect: the words for why a server does not connect (not on /malware). On /errors, which has no
// popular servers, there is only pasting, and that reason is the first answer.
export function CheckDesk({ popular, malware = false, connect, children }: { popular?: Promise<Pick[]>; malware?: boolean; connect?: ConnectText; children: React.ReactNode }) {
  const { t } = useI18n();
  const c = t.check;
  const errors = popular ? undefined : connect;
  const [tab, setTab] = useState<"pick" | "paste">(malware || errors ? "paste" : "pick");
  const [picked, setPicked] = useState<(Pick & { progress: ReturnType<typeof startCheck> })[]>([]); // newest first, so its answer is at the top
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [retrying, setRetrying] = useState(false);
  const [pasted, setPasted] = useState<Checked[] | null>(null);
  const [reason, setReason] = useState<Why | null>(null);
  const [back, setBack] = useState<{ ids: string; n: number } | null>(null); // watched on the way back from sign-in
  const onDone = useCallback((names: string[], n: number) => setBack({ ids: names.join(), n }), []);
  const heading = useRef<HTMLHeadingElement>(null);

  // To the answer: under the form on phones, and its top can be out of sight beside a long form.
  const jump = () =>
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: narrow() ? "start" : "nearest" });
    });

  const form = useChecker((r, why) => {
    setPasted(r);
    setReason(why);
    if (r || why) jump();
  }, errors);
  const why = tab === "paste" && connect && reason && (errors || reason.asked || reason.causes.some((x) => x.sure)) ? reason : null;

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

  // Only npm and PyPI packages have a version to watch (app/watch-actions.ts checks again).
  const watchable =
    tab === "pick"
      ? picked.flatMap(({ name }) => {
          const a = answers[name];
          return typeof a === "object" && a.runs.some((r) => r === "npm" || r === "pypi") ? [{ name, title: a.title }] : [];
        })
      : [...new Map(pasted?.flatMap((r) => (r.watch ? [[r.watch, { name: r.watch, title: r.title ?? r.name }] as const] : []))).values()];
  const ids = watchable.map((s) => s.name).join();
  const leftOut = tab === "pick" ? picked.filter((p) => !watchable.some((s) => s.name === p.name)).map((p) => p.title) : (pasted?.filter((r) => !r.watch).map((r) => r.name) ?? []);

  // A version reported as malware comes before anything else about the config.
  const hacked = !!pasted?.some((r) => isMalware(r.signals));
  const reasons = why && connect && <WhyNot why={why} text={connect} servers={pasted?.length ?? 0} heading={hacked ? undefined : heading} />;

  return (
    <div className="grid gap-x-12 gap-y-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-x-16">
      <div className="min-w-0">
        {children}
        <div role="tablist" className="mb-6 mt-8 flex gap-6 border-b border-line" hidden={!popular}>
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
        <WatchFromUrl onDone={onDone} />
        {tab === "pick" && popular ? (
          <>
            <Search
              label={c.pickLabel}
              placeholder={c.pickPlaceholder}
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
          <div className={errors && "mt-8"}>
            <Checker form={form} answered={(!!pasted || !!why) && form.checked} page={malware || errors ? "/check" : undefined} errors={errors} />
          </div>
        )}
        {errors && (
          <div className="mt-8 space-y-2 border-t border-line pt-5 text-pretty text-[13px] leading-5 text-muted">
            <p>{errors.tip}</p>
            <Code text="claude mcp list" />
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-12">
      {!hacked && reasons}
      {rows ? (
        <Report rows={rows} heading={reasons && !hacked ? undefined : heading} howPage={malware ? "" : undefined} title={found?.title ?? c.report} after={found && looked && <WatchAll key={ids} servers={watchable} leftOut={leftOut} on={back?.ids === ids ? back.n : null} />} foot={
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
          {tab === "paste" && pasted && (
            <PinVersions
              checked={why?.fixed ? pasted.filter((r) => r.answer?.gone !== "version") : pasted}
              source={why?.fixed?.whole ? why.fixed.text : form.source}
              same={why?.fixed?.whole ? connect?.both : undefined}
              quiet={!!why?.fixed}
            />
          )}
          {found?.share && !(tab === "paste" && form.isExample) && (
            <div className="mt-4 flex">
              <ShareResult text={found.share} />
            </div>
          )}
        </Report>
      ) : (
        !why && (errors ? <WhyNot why={WHY_EXAMPLE} text={errors} servers={2} title={errors.example} /> : <Report rows={malware ? MALWARE_EXAMPLE : EXAMPLE} title={c.reportExample} foot={tab === "pick" ? c.reportEmpty : c.sentEmpty} />)
      )}
      {hacked && reasons}
      </div>
    </div>
  );
}

function Tiles({ popular, on, toggle }: { popular: Promise<Pick[]>; on: (name: string) => boolean; toggle: (p: Pick) => void }) {
  return (
    <ul className={tiles}>
      {use(popular).map((p) => (
        <Tile key={p.name} p={p} on={on(p.name)} toggle={toggle} />
      ))}
    </ul>
  );
}
