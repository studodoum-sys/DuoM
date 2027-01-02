"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type RefObject } from "react";
import { SEV } from "@/app/advisory-links";
import { Code } from "@/app/code";
import { GainLines } from "@/app/gains";
import { useI18n } from "@/app/i18n";
import { Icon } from "@/app/material-icon";
import { ServerIcon } from "@/app/server-card";
import { Search, Tile, tiles, type Pick } from "@/app/server-picker";
import { Split } from "@/app/split";
import { unwatch, watchServers } from "@/app/watch-actions";
import type { Gains } from "@/lib/changes";
import { fmt } from "@/lib/i18n/config";
import type { MyServer, Problem } from "@/lib/my-servers";

type Mine = MyServer & { gains: Gains | null };
type Bad = Mine & { problem: Problem };
const link = "underline decoration-line underline-offset-4 hover:decoration-fg";

// One sentence says what to do today, a shelf of icons shows what is watched. Nothing watched yet: picking comes first.
// back: the page a new account came for, "/" when there is none.
export function MyServers({ servers, popular, back }: { servers: Mine[]; popular: Pick[]; back: string }) {
  const [adding, setAdding] = useState(false);
  const picking = adding || !servers.length;
  // The view changes under the reader: back to the top, where its new title gets the focus.
  const heading = useRef<HTMLHeadingElement>(null);
  const before = useRef(picking);
  useEffect(() => {
    if (before.current === picking) return;
    before.current = picking;
    scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [picking]);
  return picking ? <Picker heading={heading} popular={popular} mine={servers.map((s) => s.name)} back={back} close={() => setAdding(false)} /> : <Today heading={heading} servers={servers} back={back} add={() => setAdding(true)} />;
}

function Today({ heading, servers, back, add }: { heading: RefObject<HTMLHeadingElement | null>; servers: Mine[]; back: string; add: () => void }) {
  const { t } = useI18n();
  const m = t.mine;
  const bad = servers.filter((s): s is Bad => !!s.problem);
  const checked = servers.filter((s) => s.checked).length;
  const off = servers.filter((s) => !s.checked).map((s) => s.title);
  const [one] = bad;
  // DuoM does not know which version someone runs, so a version to change to always comes with "if you use it".
  const todo = (p: Problem) => (p.malware ? m.drop : p.to ? fmt(m.change, { v: p.to }) : m.look);
  const note = one ? (bad.length > 1 ? m.manyNote : "") : checked > 1 ? fmt(m.calmMany, { n: checked }) : checked ? m.calmOne : "";
  return (
    <div className="min-h-[calc(100svh-var(--header)-8rem)] pb-10">
      <h1 ref={heading} tabIndex={-1} className="wrap-anywhere mt-5 text-balance text-[31px] font-semibold leading-[1.28] tracking-[-0.035em] outline-none sm:mt-10 sm:text-[52px] sm:leading-[1.24]">
        {bad.length === 1 && <span className="mb-1 block text-[21px] leading-[1.4] tracking-[-0.025em] sm:mb-1.5 sm:text-[30px]">{one.title} </span>}
        {!one ? (checked ? m.calm : m.none) : bad.length > 1 ? fmt(m.many, { n: bad.length }) : todo(one.problem)}
      </h1>
      {bad.length === 1 && (
        <div className="mt-[18px]">
          <Known problem={one.problem} using className="text-[15px] tracking-[-0.015em] sm:text-[17px]" />
          <Fix server={one} main />
        </div>
      )}
      {note && <p className="mt-[18px] whitespace-pre-line text-[15px] leading-[1.6] tracking-[-0.015em] text-muted sm:text-[17px]">{note}</p>}
      {bad.length > 1 && (
        <ul className="mt-10 space-y-9 sm:mt-12">
          {bad.map((s) => (
            <li key={s.name} className="flex gap-4 sm:gap-5">
              <ServerIcon icon={s.icon} name={s.name} title={s.title} size={44} />
              <div className="min-w-0 flex-1">
                <h2 className="wrap-anywhere text-[15px] font-medium leading-6">{s.title}</h2>
                <p className="wrap-anywhere text-[21px] font-semibold leading-[1.4] tracking-[-0.025em] sm:text-[24px]">{todo(s.problem)}</p>
                <Known problem={s.problem} className="mt-1.5 text-[15px]" />
                <Fix server={s} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Shelf servers={servers} add={add} />
      {back !== "/" && (
        <Link href={back} className="press btn btn-soft mt-12">
          {m.back}
        </Link>
      )}
      {off.length > 0 && <p className="mt-9 text-pretty text-[14px] text-muted">{fmt(m.unchecked, { names: off.join(", ") })}</p>}
    </div>
  );
}

function Known({ problem: p, using = false, className }: { problem: Problem; using?: boolean; className: string }) {
  const { t } = useI18n();
  const note = p.malware ? t.check.malFix : !p.change ? t.mine.noFix : using && t.mine.using;
  return (
    <p className={`flex gap-[9px] ${className}`}>
      <span className={SEV[p.severity]} role="img" aria-label={t.signals.severity[p.severity]}>
        ▲
      </span>
      <span>
        {fmt(p.malware ? t.mine.malware : t.mine.vuln, { v: p.from })}
        {note && <span className={`mt-1 block max-w-xl text-pretty ${p.malware ? "" : "text-muted"}`}>{note}</span>}
      </span>
    </p>
  );
}

// What to do about it: the steps open under the button. No version to change to, or malware: its page says more.
function Fix({ server: { name, problem: p, gains }, main = false }: { server: Bad; main?: boolean }) {
  const { t } = useI18n();
  const m = t.mine;
  const [open, setOpen] = useState(false);
  const gap = main ? "mt-[26px] sm:mt-8" : "mt-4";
  if (p.malware || !p.change || !p.to)
    return (
      <Link href={`/servers/${name}`} className={`press btn ${main ? "btn-lg btn-main" : "btn-sm btn-soft"} ${gap}`}>
        {m.details}
      </Link>
    );
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`press btn ${main ? "btn-lg" : "btn-sm"} ${main && !open ? "btn-main" : "btn-soft"} ${gap}`}>
        {open ? t.bundle.hide : m.how}
      </button>
      {open && (
        <div className="moves open-down max-w-xl">
          <div>
            <h2 className="pt-7 text-[15px] font-semibold leading-6">{t.gains.title}</h2>
            <GainLines pkg={p.pkg} from={p.from} to={p.to} known={p.known} gains={gains} className="mt-1.5" />
            <ol className="list-decimal space-y-4 pl-5 pt-7 text-[15px] leading-6 marker:text-muted">
              <li>
                {m.steps[0]}{" "}
                <Link href="/check#where" className={`text-muted ${link}`}>
                  {m.where}
                </Link>
              </li>
              <li className="space-y-2.5">
                <p>{m.steps[1]}</p>
                <Code text={p.change} />
              </li>
              <li>{m.steps[2]}</li>
            </ol>
            <p className="mt-5 text-pretty text-[13px] leading-5 text-muted">{m.fixed}</p>
          </div>
        </div>
      )}
    </>
  );
}

const face = "block [&>*]:!size-16 [&>*]:!rounded-[16px] sm:[&>*]:!size-[72px] sm:[&>*]:!rounded-[18px]";

function Shelf({ servers, add }: { servers: MyServer[]; add: () => void }) {
  const { t } = useI18n();
  const m = t.mine;
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, start] = useTransition();
  return (
    <section className="mt-16 sm:mt-[88px]">
      <div className="flex items-baseline gap-3.5 text-[15px]">
        <h2 className="font-semibold">{m.h1}</h2>
        <button type="button" onClick={() => setEditing(!editing)} className="press -my-2 py-2 text-muted hover:text-fg">
          {editing ? m.done : m.edit}
        </button>
      </div>
      <ul className="mt-6 grid grid-cols-[repeat(4,64px)] justify-between gap-y-[26px] sm:grid-cols-[repeat(auto-fill,72px)] sm:justify-start sm:gap-x-12 sm:gap-y-8">
        {servers.map((s) => {
          const level = s.problem?.severity ?? (s.high ? "high" : null);
          const body = (
            <>
              <span className={`relative ${face} ${s.checked ? "" : "opacity-40"}`}>
                <ServerIcon icon={s.icon} name={s.name} title={s.title} size={72} />
              </span>
              <Name muted={!s.checked}>
                {level && (
                  <span className={`mr-[5px] text-[11px] ${SEV[level]}`} role="img" aria-label={t.signals.severity[level]}>
                    ▲
                  </span>
                )}
                {s.title}
              </Name>
            </>
          );
          return (
            <li key={s.name} className="relative">
              {editing ? (
                <button type="button" disabled={busy} aria-label={fmt(t.check.pickRemove, { name: s.title })} onClick={() => start(async () => (await unwatch(s.name), start(() => router.refresh())))} className="press block w-full text-left disabled:opacity-50">
                  {body}
                  <span className="pop absolute -left-2 -top-2 flex size-6 items-center justify-center rounded-full bg-fg text-bg">
                    <Icon name="close" size={14} />
                  </span>
                </button>
              ) : (
                <Link href={`/servers/${s.name}`} className="press block">
                  {body}
                </Link>
              )}
            </li>
          );
        })}
        <li>
          <button type="button" onClick={add} className="press block w-full text-left text-muted hover:text-fg">
            <span className={face}>
              <span className="flex items-center justify-center border border-line">
                <Icon name="add" size={24} />
              </span>
            </span>
            <Name>{m.add}</Name>
          </button>
        </li>
      </ul>
    </section>
  );
}

// Wider than its icon, up to the next one: most names fit in two lines.
const Name = ({ muted = false, children }: { muted?: boolean; children: React.ReactNode }) => (
  <span className={`-mr-4 mt-[9px] line-clamp-2 text-[13px] font-medium leading-[1.35] tracking-[-0.01em] sm:-mr-10 sm:mt-3 sm:text-[14px] ${muted ? "text-muted" : ""}`}>{children}</span>
);

function Picker({ heading, popular, mine, back, close }: { heading: RefObject<HTMLHeadingElement | null>; popular: Pick[]; mine: string[]; back: string; close: () => void }) {
  const { t, lang } = useI18n();
  const m = t.mine;
  const router = useRouter();
  const [picked, setPicked] = useState<Pick[]>([]);
  const [failed, setFailed] = useState(false);
  const [busy, start] = useTransition();
  const on = (name: string) => picked.some((p) => p.name === name);
  const toggle = (p: Pick) => setPicked((now) => (now.some((x) => x.name === p.name) ? now.filter((x) => x.name !== p.name) : [...now, p]));
  const offered = popular.filter((p) => !mine.includes(p.name));
  const found = picked.filter((p) => !offered.some((x) => x.name === p.name)); // picked in the search field
  const save = () =>
    start(async () => {
      setFailed(false);
      const r = await watchServers(picked.map((p) => p.name), lang).catch(() => null);
      if (r && "error" in r && r.error === "signIn") return router.push("/sign-in?next=/account/servers");
      if (!r || "error" in r || !r.added) return start(() => setFailed(true));
      // Together, so the old list never shows in between.
      start(() => {
        router.refresh();
        close();
      });
    });
  return (
    <Split
      side={
        <div className="space-y-4">
          <h1 ref={heading} tabIndex={-1} className="page-title outline-none">
            {mine.length ? m.h1 : m.ask}
          </h1>
          <p className="whitespace-pre-line text-pretty text-[15px] leading-relaxed text-muted">{m.lead}</p>
        </div>
      }
    >
      <div className="max-w-2xl">
        <Search
          label={m.search}
          placeholder={m.search}
          onPick={(p) => !on(p.name) && toggle(p)}
          // Only what watchServers takes: listed, with an npm or PyPI package.
          unfit={(h) => (mine.includes(h.name) ? m.already : !(h.listed && h.kinds.some((k) => k === "npm" || k === "pypi")) && m.unfit)}
        />
        <h2 className="mb-3 mt-6 text-[13px] text-muted">{m.popular}</h2>
        <ul className={tiles}>
          {[...found, ...offered].map((p) => (
            <Tile key={p.name} p={p} on={on(p.name)} toggle={toggle} />
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-3">
          <button type="button" disabled={!picked.length || busy} onClick={save} className="press btn btn-lg btn-main max-sm:w-full">
            {picked.length ? fmt(m.watchN, { n: picked.length }) : m.watch}
          </button>
          {mine.length > 0 ? (
            <button type="button" onClick={close} className="press btn btn-lg btn-quiet max-sm:w-full">
              {m.cancel}
            </button>
          ) : (
            <Link href={back} className="press btn btn-lg btn-quiet max-sm:w-full">
              {m.later}
            </Link>
          )}
          {failed && (
            <p role="alert" className="basis-full text-[13px] text-sev-high">
              {m.failed}
            </p>
          )}
        </div>
        <p className="mt-4 text-pretty text-[13px] leading-5 text-muted">{t.watch.allNote}</p>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[14px] text-muted">
          <Link href="/check#paste" className={`hover:text-fg pointer-coarse:py-2 ${link}`}>
            {m.file}
          </Link>
          {!mine.length && (
            <Link href="/start" className={`hover:text-fg pointer-coarse:py-2 ${link}`}>
              {m.start}
            </Link>
          )}
        </div>
      </div>
    </Split>
  );
}
