"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { inputCls } from "@/app/field";
import { useI18n } from "@/app/i18n";
import { createCheck, outgoing, readPasted, type Checked } from "@/lib/check-config";

const EXAMPLE = `{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    },
    "context7": {
      "command": "npx",
      "args": ["-y", "mcp-remote@0.1.15", "https://mcp.context7.com/mcp"]
    },
    "zotero": {
      "command": "uvx",
      "args": ["--from", "zotero-mcp-server==0.18.1", "zotero-mcp"]
    }
  }
}`;
const SOURCE = "https://github.com/studodoum-sys/DuoM/blob/main/";
const RANK = { high: 3, medium: 2, low: 1, info: 0 };
const worst = (r: Checked) => Math.max(-1, ...r.signals.map((s) => RANK[s.severity]));

// What is pasted, and checking it; the answers go to the report beside the form (null: none yet). Kept above the form, so it
// stays while the other tab is open and the search field can hand a pasted command over.
export function useChecker(onResults: (r: Checked[] | null) => void) {
  const c = useI18n().t.check;
  const [text, setText] = useState("");
  const [source, setSource] = useState(""); // what the answers are about: the text field can change after a check, and a file is shown there in short
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<ReturnType<typeof createCheck> | null>(null);
  const [retryText, setRetryText] = useState<string | null>(null);

  async function attempt(check: ReturnType<typeof createCheck>, input: string) {
    setBusy(true);
    try {
      const { checked, retryable } = await check();
      if (current.current !== check) return;
      setRetryText(retryable ? input : null);
      if (!retryable) current.current = null;
      onResults(checked.sort((a, b) => worst(b) - worst(a)));
    } finally {
      if (!current.current || current.current === check) setBusy(false);
    }
  }

  function retry() {
    if (!busy && current.current && retryText === text) return attempt(current.current, text);
  }

  async function run(pasted: string, whole = pasted) {
    current.current = null;
    setRetryText(null);
    setBusy(false);
    setText(pasted);
    setSource(whole);
    setError("");
    onResults(null);
    let servers;
    try {
      servers = readPasted(pasted);
    } catch {
      return setError(c.unreadable);
    }
    if (!servers.length) return setError(c.none);
    current.current = createCheck(servers, pasted === EXAMPLE ? "example" : "web");
    await attempt(current.current, pasted);
  }

  // Read here, never uploaded. Only its servers go into the field: ~/.claude.json also holds the history of every project.
  async function open(file: File) {
    const whole = file.size < 50_000_000 ? await file.text() : "";
    let servers: ReturnType<typeof readPasted> = [];
    try {
      servers = readPasted(whole);
    } catch {
      return setError(c.unreadable);
    }
    if (!servers.length) return setError(c.none);
    const mcpServers: Record<string, unknown> = {};
    servers.forEach((s, i) => (mcpServers[s.name in mcpServers ? `${s.name} (${i + 1})` : s.name] = s.server)); // two projects can use the same name
    await run(JSON.stringify({ mcpServers }, null, 2), whole);
  }

  return { text, setText, source, busy, error, run, open, retry: retryText === text ? retry : null, example: text === EXAMPLE };
}

// where: the list of config file places, which only /check has.
export function Checker({ form: { text, setText, busy, error, run, open }, where }: { form: ReturnType<typeof useChecker>; where: string }) {
  const { t } = useI18n();
  const c = t.check;
  const file = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => {
    try {
      const servers = readPasted(text);
      return servers.length ? outgoing(servers, text === EXAMPLE ? "example" : "web") : "";
    } catch {
      return "";
    }
  }, [text]);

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
          onDrop={(e) => {
            const [dropped] = e.dataTransfer.files;
            if (!dropped) return;
            e.preventDefault();
            void open(dropped);
          }}
          rows={8}
          required
          spellCheck={false}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby="config-note"
          placeholder={'npx -y @playwright/mcp@latest\n\n{\n  "mcpServers": { … }\n}'}
          className={`${inputCls} resize-y font-mono leading-6`}
        />
        <p id="config-note" role={error ? "alert" : undefined} className={`mt-2 text-[13px] leading-5 ${error ? "text-sev-high" : "text-muted"}`}>
          {error || c.privacy}
        </p>
        <details className="mt-2 text-[13px] leading-5">
          <summary className="cursor-pointer pointer-coarse:py-2 text-muted underline underline-offset-2 hover:text-fg">{c.sentTitle}</summary>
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
          <input
            ref={file}
            type="file"
            hidden
            onChange={(e) => {
              const [chosen] = e.target.files ?? [];
              e.target.value = ""; // the same file can be chosen again after a change
              if (chosen) void open(chosen);
            }}
          />
          <button type="button" disabled={busy} onClick={() => file.current?.click()} className="press btn btn-lg btn-soft">
            {c.openFile}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(EXAMPLE)}
            className="press btn btn-lg btn-quiet"
          >
            {c.example}
          </button>
        </div>
        <p className="mt-3 text-[13px] leading-5 text-muted">
          {c.openHint}{" "}
          <Link href={where} className="underline underline-offset-2 hover:text-fg">
            {c.openLink}
          </Link>
        </p>
      </form>
    </>
  );
}
