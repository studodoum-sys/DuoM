"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { SEV, withLinks } from "@/app/advisory-links";
import { inputCls } from "@/app/field";
import { useI18n } from "@/app/i18n";
import { checkServers, outgoing, readPasted, type Checked } from "@/lib/check-config";
import { fmt } from "@/lib/i18n/config";
import { WatchAll, WatchFromUrl } from "@/app/watch-button";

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
const SOURCE = "https://github.com/studodoum-sys/DuoM/blob/main/";
// Well-known servers whose pages show what a result looks like; Resend has a signal, the others have none.
const KNOWN = [
  ["GitHub", "/servers/io.github.github/github-mcp-server"],
  ["Playwright", "/servers/io.github.microsoft/playwright-mcp"],
  ["Resend", "/servers/com.resend/mcp"],
] as const;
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
  const preview = useMemo(() => {
    try {
      const servers = readPasted(text);
      return servers.length ? outgoing(servers, text === EXAMPLE ? "example" : "web") : "";
    } catch {
      return "";
    }
  }, [text]);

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
      <WatchFromUrl />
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
        <details className="mt-2 text-[13px] leading-5">
          <summary className="cursor-pointer text-muted underline underline-offset-2 hover:text-fg">{c.sentTitle}</summary>
          {preview ? <pre className="mt-2 overflow-x-auto font-mono text-[12px] leading-5">{preview}</pre> : <p className="mt-2 text-muted">{c.sentEmpty}</p>}
          <p className="mt-2 text-muted">
            {c.sentCode}{" "}
            <a href={`${SOURCE}packages/cli/src/mcp-config.mjs`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-fg">
              mcp-config.mjs
            </a>
            ,{" "}
            <a href={`${SOURCE}apps/web/lib/check-config.ts`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-fg">
              check-config.ts
            </a>
          </p>
        </details>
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
        <p className="mt-3 text-[13px] leading-5 text-muted">
          {c.known}{" "}
          {KNOWN.map(([name, href], i) => (
            <span key={href}>
              {i > 0 && ", "}
              <Link href={href} className="underline underline-offset-2 hover:text-fg">
                {name}
              </Link>
            </span>
          ))}
        </p>
      </form>

      {results && (
        <section className="fade-in mt-14">
          <h2 ref={heading} tabIndex={-1} className="scroll-mt-32 text-xl font-semibold outline-none">
            {high ? fmt(c.foundHigh, { n: results.length, high }) : fmt(c.foundNone, { n: results.length })}
          </h2>
          {notLooked > 0 && <p className="mt-1 text-[14px] text-muted">{fmt(c.notLooked, { n: notLooked })}</p>}
          <WatchAll names={results.flatMap((r) => (r.watch ? [r.watch] : []))} />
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
