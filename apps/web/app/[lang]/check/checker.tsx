"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { inputCls } from "@/app/field";
import { useI18n } from "@/app/i18n";
import { startCheck } from "@/lib/check-progress";
import { countStep } from "@/app/step";
import { createCheck, outgoing, readPasted, type Checked } from "@/lib/check-config";
import { diagnose, meant, readBroken, type Reading, type Why } from "@/lib/connect";
import type { ConnectText } from "@/lib/connect-text";
import { systemOf } from "@/lib/system";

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
// On /errors: a message, a value nobody filled in, and a whole command in one field.
const BROKEN = `MCP error -32000: Connection closed

{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "<allowed_directory>"]
    },
    "context7": {
      "command": "npx -y @upstash/context7-mcp"
    }
  }
}`;
const SOURCE = "https://github.com/studodoum-sys/DuoM/blob/main/";
const RANK = { high: 3, medium: 2, low: 1, info: 0 };
const worst = (r: Checked) => Math.max(-1, ...r.signals.map((s) => RANK[s.severity]));

// What is pasted, and checking it; the answers go to the report beside the form (null: none yet). Kept above the form, so it
// stays while the other tab is open and the search field can hand a pasted command over. errors: the words of /errors, on that page.
export function useChecker(onResults: (r: Checked[] | null, why: Why | null) => void, errors?: ConnectText) {
  const c = useI18n().t.check;
  const example = errors ? BROKEN : EXAMPLE;
  const [text, setText] = useState("");
  const [source, setSource] = useState(""); // the config the answers are about: the text field can change after a check, and a file is shown there in short
  const [progress, setProgress] = useState<ReturnType<typeof startCheck> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<ReturnType<typeof createCheck> | null>(null);
  const [retryText, setRetryText] = useState<string | null>(null);
  const [checkedText, setCheckedText] = useState("");
  const reading = useRef<Reading | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  async function attempt(check: ReturnType<typeof createCheck>, input: string) {
    setBusy(true);
    try {
      const { checked, retryable } = await check();
      const why = reading.current && (await diagnose(reading.current, checked, systemOf(navigator.userAgent)));
      if (current.current !== check) return;
      setRetryText(retryable ? input : null);
      if (!retryable) current.current = null;
      setCheckedText(input);
      onResults(checked.sort((a, b) => worst(b) - worst(a)), why);
    } finally {
      if (!current.current || current.current === check) setBusy(false);
    }
  }

  async function retry() {
    if (!busy && current.current && retryText === text) await attempt(current.current, text);
  }

  async function run(pasted: string, whole = pasted) {
    current.current = null;
    setRetryText(null);
    setBusy(false);
    setText(pasted);
    setError("");
    onResults(null, null);
    setProgress(null);
    const read = readBroken(whole);
    reading.current = read;
    setSource(read.config ?? "");
    if (!read.servers.length) {
      if (!read.problem) return setError(errors?.unknown ?? unread(whole));
      setCheckedText(pasted); // only an error message: nothing to ask about
      return onResults(null, await diagnose(read, [], systemOf(navigator.userAgent)));
    }
    const own = pasted !== example;
    current.current = createCheck(meant(read), own ? "web" : "example");
    if (own) setProgress(startCheck(countStep));
    await attempt(current.current, pasted);
  }

  function unread(whole: string) {
    try {
      readPasted(whole);
      return c.none;
    } catch {
      return c.unreadable;
    }
  }

  // Read here, never uploaded. Only its servers go into the field: ~/.claude.json also holds the history of every project.
  async function open(file: File) {
    const whole = file.size < 50_000_000 ? await file.text() : "";
    const { servers, problem } = readBroken(whole);
    if (!servers.length) return problem ? run(whole.slice(-20_000)) : setError(errors?.unknown ?? unread(whole)); // a log file: its newest part
    const mcpServers: Record<string, unknown> = {};
    servers.forEach((s, i) => (mcpServers[s.name in mcpServers ? `${s.name} (${i + 1})` : s.name] = s.server)); // two projects can use the same name
    await run(JSON.stringify({ mcpServers }, null, 2), whole);
  }

  return { field, progress, text, setText, source, busy, error, run, open, retry: retryText === text ? retry : null, checked: checkedText === text, example, isExample: text === example };
}

// page: "/check" when this form is on another page. The list of config file places and the command that finds them are there.
// answered: this text has its answer, so the next step is over there and not this button.
export function Checker({ form: { field, text, setText, busy, error, run, open, example }, answered, page = "", errors }: { form: ReturnType<typeof useChecker>; answered: boolean; page?: string; errors?: ConnectText }) {
  const { t } = useI18n();
  const c = t.check;
  const file = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => {
    const servers = meant(readBroken(text));
    return servers.length ? outgoing(servers, text === example ? "example" : "web") : "";
  }, [text, example]);

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(text);
        }}
      >
        <label htmlFor="config" className="block pb-2 text-[13px] font-medium">
          {errors?.label ?? c.label}
        </label>
        <textarea
          ref={field}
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
          placeholder={`${errors ? "MCP error -32000: Connection closed" : "npx -y @playwright/mcp@latest"}\n\n{\n  "mcpServers": { … }\n}`}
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
          <button disabled={busy} className={`press btn btn-lg ${answered ? "btn-soft" : "btn-main"}`}>
            {busy ? c.busy : (errors?.go ?? c.go)}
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
            onClick={() => void run(example)}
            className="press btn btn-lg btn-quiet"
          >
            {errors?.example ?? c.example}
          </button>
        </div>
        <p className="mt-3 text-[13px] leading-5 text-muted">
          {c.openHint}{" "}
          <Link href={`${page}#where`} className="mr-3 underline underline-offset-2 hover:text-fg">
            {c.openLink}
          </Link>{" "}
          <Link href={`${page}#all`} className="underline underline-offset-2 hover:text-fg">
            {c.allTitle}
          </Link>
        </p>
      </form>
    </>
  );
}
