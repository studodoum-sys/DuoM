"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { SEV, withLinks } from "@/app/advisory-links";
import { inputCls } from "@/app/field";
import { useI18n } from "@/app/i18n";
import { checkServers, readPasted, type Checked } from "@/lib/check-config";
import { fmt } from "@/lib/i18n/config";

const EXAMPLE = `{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    },
    "context7": {
      "command": "npx",
      "args": ["-y", "mcp-remote@0.1.15", "https://mcp.context7.com/mcp"]
    }
  }
}`;
const RANK = { high: 3, medium: 2, low: 1, info: 0 };
const worst = (r: Checked) => Math.max(-1, ...r.signals.map((s) => RANK[s.severity]));

export function Checker() {
  const { t } = useI18n();
  const c = t.check;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Checked[] | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  async function run(pasted: string) {
    setError("");
    setResults(null);
    let servers;
    try {
      servers = readPasted(pasted);
    } catch {
      return setError(c.unreadable);
    }
    if (!servers.length) return setError(c.none);
    setBusy(true);
    const checked = await checkServers(servers, pasted === EXAMPLE ? "example" : "web").finally(() => setBusy(false));
    setResults(checked.sort((a, b) => worst(b) - worst(a)));
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" }); // the results open under a tall form: without this, nothing seems to happen
    });
  }

  const high = results?.filter((r) => worst(r) === RANK.high).length ?? 0;
  const notLooked = results?.filter((r) => r.state === "local" || r.state === "failed").length ?? 0;
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(text);
        }}
      >
        <label htmlFor="config" className="block pb-2 text-[13px] font-medium">
          {c.label}
        </label>
        <textarea
          id="config"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={12}
          required
          spellCheck={false}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby="config-note"
          placeholder={'{\n  "mcpServers": { … }\n}'}
          className={`${inputCls} resize-y font-mono leading-6`}
        />
        <p id="config-note" role={error ? "alert" : undefined} className={`mt-2 text-[13px] leading-5 ${error ? "text-sev-high" : "text-muted"}`}>
          {error || c.privacy}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button disabled={busy} className="press btn btn-lg btn-main">
            {busy ? c.busy : c.go}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setText(EXAMPLE);
              void run(EXAMPLE);
            }}
            className="press btn btn-lg btn-quiet"
          >
            {c.example}
          </button>
        </div>
      </form>

      {results && (
        <section className="fade-in mt-14">
          <h2 ref={heading} tabIndex={-1} className="scroll-mt-32 text-xl font-semibold outline-none">
            {high ? fmt(c.foundHigh, { n: results.length, high }) : fmt(c.foundNone, { n: results.length })}
          </h2>
          {notLooked > 0 && <p className="mt-1 text-[14px] text-muted">{fmt(c.notLooked, { n: notLooked })}</p>}
          <ul className="mt-4 divide-y divide-line">
            {results.map((r, i) => (
              <li key={i} className="py-5">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <h3 className="break-all text-[16px] font-semibold">{r.name}</h3>
                  {r.href && (
                    <Link href={r.href} className="text-[14px] text-muted underline underline-offset-2 hover:text-fg">
                      {r.title}
                    </Link>
                  )}
                </div>
                <p className="mt-1 break-all font-mono text-[12px] leading-5 text-muted">{r.runs}</p>
                {r.basis && <p className="mt-1 text-[13px] leading-5 text-muted">{fmt(r.basis.pinned ? c.basisPinned : c.basisLatest, { v: r.basis.version })}</p>}
                <ul className="mt-3 space-y-2.5 text-[14px] leading-6">
                  {r.signals.map((s, j) => (
                    <li key={j}>
                      <span className={`font-medium ${SEV[s.severity]}`}>{t.signals.severity[s.severity]}</span> {t.signals.messages[s.message] ?? s.message}
                      {s.evidence !== r.runs && <span className="block break-all font-mono text-[12px] leading-5 text-muted">{withLinks(s.evidence)}</span>}
                    </li>
                  ))}
                  {r.state === "failed" ? <li className="text-muted">{c.failed}</li> : r.state === "unlisted" ? <li className="text-muted">{c.unlisted}</li> : !r.signals.length && <li className="text-muted">{t.card.noSignals}</li>}
                </ul>
              </li>
            ))}
          </ul>
          <p className="border-t border-line pt-4 text-[13px] text-muted">{t.signals.noteMcp}</p>
        </section>
      )}
    </>
  );
}
