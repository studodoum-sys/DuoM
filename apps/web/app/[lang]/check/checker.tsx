"use client";

import { useMemo, useState } from "react";
import { inputCls } from "@/app/field";
import { useI18n } from "@/app/i18n";
import { checkServers, outgoing, readPasted, type Checked } from "@/lib/check-config";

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
const RANK = { high: 3, medium: 2, low: 1, info: 0 };
const worst = (r: Checked) => Math.max(-1, ...r.signals.map((s) => RANK[s.severity]));

// The pasted config and its form; the answers go up to the report beside it (null: none yet).
export function Checker({ onResults }: { onResults: (r: Checked[] | null) => void }) {
  const { t } = useI18n();
  const c = t.check;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
    onResults(null);
    let servers;
    try {
      servers = readPasted(pasted);
    } catch {
      return setError(c.unreadable);
    }
    if (!servers.length) return setError(c.none);
    setBusy(true);
    const checked = await checkServers(servers, pasted === EXAMPLE ? "example" : "web").finally(() => setBusy(false));
    onResults(checked.sort((a, b) => worst(b) - worst(a)));
  }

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
          rows={8}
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
            className="press btn btn-lg btn-soft"
          >
            {c.example}
          </button>
        </div>
      </form>
    </>
  );
}
