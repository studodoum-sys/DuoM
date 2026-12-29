"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { sourceNote, withLinks } from "@/app/advisory-links";
import { CopyButton } from "@/app/code";
import { GainLines } from "@/app/gains";
import { useI18n } from "@/app/i18n";
import { Icon } from "@/app/material-icon";
import { pinRows, sinceMaker, withPins, type Checked, type PinRow } from "@/lib/check-config";
import { ago } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { parsePackage } from "@/lib/versions";

const DAY = 86_400_000;
// In whole days that have passed: "7 days ago" next to "not out for a week yet" would be a contradiction.
const days = (at: number, lang: string) => ago(new Date(Date.now() - Math.floor((Date.now() - at) / DAY) * DAY), lang);

// Under the count of a checked config: asks for the versions to pin, then opens a list of them with the changed text to copy.
// same: what else changed in this text, when it is not the one that was pasted. quiet: there is another main button over it.
export function PinVersions({ checked, source, same, quiet = false }: { checked: Checked[]; source: string; same?: string; quiet?: boolean }) {
  const { t, lang } = useI18n();
  const c = t.check;
  const id = useId();
  const [rows, setRows] = useState<PinRow[] | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!checked.some((x) => x.pin)) return null;

  async function toggle() {
    if (open) return setOpen(false);
    if (!rows || rows.some((r) => r.pin === "failed")) {
      setBusy(true);
      setRows(await pinRows(checked).finally(() => setBusy(false)));
    }
    setOpen(true);
  }
  const fixed = rows && withPins(source, rows);
  const some = rows?.some((r) => r.to);
  const why = ({ pin, from }: PinRow) => {
    if (typeof pin === "string") return { risk: c.pinRisk, none: c.pinNone, failed: c.pinFailed }[pin];
    if (from.why === "malware") return c.pinMalware;
    if (from.why === "vuln") return c.pinVuln;
    return { newest: c.pinNewest, wait: fmt(c.pinWait, { v: pin.newest, ago: days(pin.newestAt, lang) }), fix: c.pinFix, older: c.pinOlder }[pin.why];
  };
  // The problem that reason is about, by number: a team that makes an exception has to write down which one.
  const named = ({ pin, from }: PinRow) => {
    const ids = (typeof pin === "object" && (from.ids ?? pin.ids)) || [];
    return ids.length > 0 && (
      <span className="font-mono text-[12px] [&_a]:whitespace-nowrap">
        {withLinks(ids.slice(0, 2).join(", "))}
        {ids.length > 2 && ` +${ids.length - 2}`}
      </span>
    );
  };
  // For a version in the config the list below says it, next to that problem.
  const saidBy = ({ pin, from }: PinRow) => {
    if (typeof pin !== "object" || from.ids || !pin.makerOnly) return null;
    return sourceNote({ makerOnly: pin.makerOnly.length === pin.ids?.length ? "all" : pin.makerOnly.length, makerSince: sinceMaker(pin.makerOnly, pin.makerSince) }, t, lang);
  };
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 6000);
    } catch {
      window.prompt(c.pinCopy, text); // the browser refused: copy by hand
    }
  }

  return (
    <div className="moves mt-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" disabled={busy} aria-expanded={open} aria-controls={id} onClick={() => void toggle()} className={`press btn ${open || quiet ? "btn-soft" : "btn-main"}`}>
          {busy ? c.pinBusy : c.pin}
          <Icon name="expandMore" size={18} className={`-mr-1 transition-transform duration-600 ease-soft ${open ? "rotate-180" : ""}`} />
        </button>
        {!open && <p className="text-balance text-[13px] leading-5 text-muted">{c.pinNote}</p>}
      </div>
      <div id={id} className="tray-rows" data-open={open}>
        <div inert={!open} className="min-w-0">
          {rows && (
            <div className="border-b border-line pb-6 pt-6">
              <h3 className="text-[17px] font-semibold tracking-[-0.02em]">{some ? c.pinTitle : c.pinNone}</h3>
              <p className="mt-1 text-pretty text-[14px] leading-6 text-muted">
                {c.pinRule}{" "}
                <Link href="/docs#pin" className="underline underline-offset-2 hover:text-fg">
                  {c.pinHow}
                </Link>
              </p>
              <ul className="mt-2 divide-y divide-line">
                {rows.map((r, i) => (
                  <li key={i} className="py-3.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5">
                      <span className="min-w-0 break-words text-[15px] font-semibold tracking-[-0.01em]">{r.name}</span>
                      {typeof r.pin === "object" && (
                        <span className="flex items-center gap-2 font-mono text-[14px] tabular-nums">
                          {r.from.now || /@latest$/.test(r.from.spec) ? <span className="text-muted">{r.from.now ?? "latest"}</span> : <span className="font-sans text-[13px] text-muted">{c.pinNoVersion}</span>}
                          <Icon name="arrowForward" size={14} className="text-muted" />
                          <span className="font-semibold">{r.pin.version}</span>
                          <span className="whitespace-nowrap font-sans text-[13px] text-muted">{days(r.pin.at, lang)}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-pretty text-[13px] leading-5 text-muted">
                      {r.from.key === "npm:mcp-remote" && "mcp-remote: "}
                      {why(r)} {named(r)}
                    </p>
                    <p className="text-pretty text-[13px] leading-5 text-muted empty:hidden">{saidBy(r)}</p>
                    {typeof r.pin === "object" && r.pin.waits && <p className="text-pretty text-[13px] leading-5 text-muted">{fmt(c.pinLonger, { n: r.pin.waits })}</p>}
                    <Brings row={r} />
                    {r.to && !fixed && (
                      <p className="mt-1 flex items-center gap-2">
                        <code className="min-w-0 break-words font-mono text-[13px]">{r.to}</code>
                        <CopyButton text={r.to} className="hover:bg-line!" />
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              {some && !fixed && <p className="mt-2 text-pretty text-[14px] leading-6">{c.pinByHand}</p>}
              {fixed && (
                <>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <button type="button" onClick={() => void copy(fixed)} className="press btn btn-main">
                      <Icon name={copied ? "check" : "contentCopy"} size={16} />
                      {c.pinCopy}
                    </button>
                    <p aria-live="polite" className="text-[13px] leading-5 text-muted">
                      {copied ? c.pinCopied : (same ?? c.pinSame)}
                    </p>
                  </div>
                  <details className="mt-4 text-[13px] leading-5" open={fixed.length < 200}>
                    <summary className="cursor-pointer pointer-coarse:py-2 text-muted underline underline-offset-2 hover:text-fg">{c.pinView}</summary>
                    <Marked text={fixed} words={rows.flatMap((r) => (r.to ? [r.to] : []))} />
                  </details>
                </>
              )}
              <p className="mt-4 text-pretty text-[13px] leading-5 text-muted">{c.pinLimit}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Malware is left, not updated: what the other version does is not the question there.
function Brings({ row: { from, pin, gains } }: { row: PinRow }) {
  const pkg = parsePackage(from.key);
  if (typeof pin !== "object" || !from.now || from.why === "malware" || !pkg) return null;
  return <GainLines pkg={pkg} from={from.now} to={pin.version} known={from.ids?.length ?? 0} gains={gains} className="mt-2" />;
}

// The changed text in grey with what changed in white.
function Marked({ text, words }: { text: string; words: string[] }) {
  const parts = text.split(new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`));
  return (
    <pre className="mt-2 max-h-80 overflow-auto font-mono text-[12px] leading-5 text-muted">
      {parts.map((p, i) => (i % 2 ? <mark key={i} className="bg-transparent font-semibold text-fg">{p}</mark> : p))}
    </pre>
  );
}
