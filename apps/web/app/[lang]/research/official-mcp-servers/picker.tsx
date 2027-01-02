"use client";

import { useRef, useState } from "react";
import { SEV } from "@/app/advisory-links";
import { useI18n } from "@/app/i18n";
import { WatchAll } from "@/app/watch-button";
import { fmt } from "@/lib/i18n/config";
import { myVersion, type MyVersion } from "@/lib/my-version";

// versions: newest first.
export type Listed = { key: string; label: string; title: string; latest: string; versions: string[]; note?: string };
export type Words = { server: string; version: string; choose: string; none: string; busy: string; found: string; some: string; clear: string; change: string; table: string; newest: string; failed: string; again: string };
const NONE = "none";

export function VersionPicker({ servers, words: w }: { servers: Listed[]; words: Words }) {
  const { t } = useI18n();
  const [server, setServer] = useState(servers[0]);
  const [chosen, setChosen] = useState("");
  const [result, setResult] = useState<MyVersion | "busy" | "failed" | null>(null);
  const asked = useRef(0); // an answer that comes after another choice belongs to nothing on the page

  async function check(choice: string) {
    const turn = ++asked.current;
    setChosen(choice);
    if (!choice) return setResult(null);
    setResult("busy");
    const r = await myVersion(server.key, choice === NONE ? server.latest : choice).catch(() => null);
    if (turn === asked.current) setResult(r ?? "failed");
  }

  const done = result && typeof result === "object" ? result : null;
  return (
    <div className="pb-2 pt-1">
      <div role="group" aria-label={w.server} className="flex flex-wrap gap-2">
        {servers.map((s) => (
          <button
            key={s.key}
            type="button"
            aria-pressed={s === server}
            onClick={() => {
              asked.current++;
              setServer(s);
              setChosen("");
              setResult(null);
            }}
            className="press chip"
          >
            {s.label}
          </button>
        ))}
      </div>
      <select aria-label={w.version} value={chosen} onChange={(e) => void check(e.target.value)} className="press mt-3 h-11 w-full rounded-field border border-line bg-bg px-3.5 text-[15px] text-fg transition-colors hover:border-fg/30 sm:max-w-xs">
        <option value="">{w.choose}</option>
        <option value={NONE}>{w.none}</option>
        {server.versions.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
      <div aria-live="polite">
        {result === "busy" && <p className="pt-5">{w.busy}</p>}
        {result === "failed" && (
          <div className="pt-5">
            <p>{w.failed}</p>
            <button type="button" onClick={() => void check(chosen)} className="press btn btn-soft btn-sm mt-3">
              {w.again}
            </button>
          </div>
        )}
        {done && (
          <div key={`${server.key} ${chosen}`} className="fade-in pt-6">
            <div className="text-[21px] font-semibold leading-[1.4] tracking-[-0.025em] text-fg sm:text-[24px]">
              {done.severity && (
                <span className={`mr-2 ${SEV[done.severity]}`} role="img" aria-label={t.signals.severity[done.severity]}>
                  ▲
                </span>
              )}
              {done.count === null ? w.some : done.count ? fmt(w.found, { n: done.count }) : w.clear}
              {done.to && <div>{fmt(w.change, { v: done.to })}</div>}
            </div>
            {done.count !== 0 && !done.to && <p className="pt-2">{w.table}</p>}
            {chosen === NONE && <p className="pt-2">{fmt(w.newest, { v: server.latest })}</p>}
            {server.note && <p className="pt-2">{server.note}</p>}
            {done.watch && (
              <div className="mt-6">
                {/* Without a version in the config there is none to keep with the name. */}
                <WatchAll servers={[{ name: chosen === NONE ? done.watch.replace(/@.*/, "@") : done.watch, title: server.title }]} leftOut={[]} on={null} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
