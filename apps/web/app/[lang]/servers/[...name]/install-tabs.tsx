"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { forWindows, type InstallOption, type KeyVar } from "@/lib/install-config";
import { Code } from "@/app/code";
import { setClient, useClient } from "@/app/client-pref";
import { useI18n } from "@/app/i18n";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";

// Codex and Grok have no SSE transport: those options are not offered to them.
const noop = () => () => {};
const onWindows = () => /Windows/.test(navigator.userAgent);

const supports = (client: string, o: InstallOption) => !(o.launch.type === "sse" && (client === "codex" || client === "grok"));

// Pick the tool first, then how the server runs (only the ways that tool supports; the easiest, remote, first),
// then the one action for that pair. What the option needs (env vars or headers) is listed for that option only.
export function InstallPanel({ options, highSignals }: { options: InstallOption[]; highSignals: string[] }) {
  const { t } = useI18n();
  const clientId = useClient();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const usable = options.map((o, i) => ({ o, i })).filter(({ o }) => supports(clientId, o));
  const easiest = usable.find(({ o }) => o.launch.type !== "stdio") ?? usable[0];
  const [picked, setPicked] = useState<number | null>(null);
  const win = useSyncExternalStore(noop, onWindows, () => false);
  const cur = usable.find((x) => x.i === picked) ?? easiest;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menu.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener("mousedown", close);
    addEventListener("keydown", close);
    return () => {
      removeEventListener("mousedown", close);
      removeEventListener("keydown", close);
    };
  }, [open]);

  if (!cur) return null;
  const o = cur.o;
  const c = o.clients.find((x) => x.id === clientId)!;
  const vars = o.launch.vars ?? [];
  const inConfig = new Set(o.launch.type === "stdio" ? o.launch.env : o.launch.headers);
  const needed = vars.filter((v) => inConfig.has(v.name));
  const optional = vars.filter((v) => !inConfig.has(v.name));
  // A high signal turns one click into an explicit confirmation.
  const confirmHigh = () =>
    !highSignals.length ||
    window.confirm(fmt(t.install.confirmServer, { list: highSignals.map((m) => t.signals.messages[m] ?? m).join("\n- "), runs: o.runs }));

  const local = o.launch.type === "stdio";
  const tool = o.launch.type === "stdio" ? TOOLS[o.launch.command] : undefined;
  const prepare = !!tool || needed.length > 0;
  // Several local (npx + Docker) or remote (HTTP + SSE) ways: the plain name alone would repeat, so the technical one follows it.
  const tabLabel = (x: InstallOption) => {
    const isLocal = x.launch.type === "stdio";
    const twins = usable.filter(({ o: y }) => (y.launch.type === "stdio") === isLocal).length > 1;
    const plain = isLocal ? t.install.methodLocal : t.install.methodRemote;
    return twins ? `${plain} (${isLocal ? x.label : x.launch.type.toUpperCase()})` : plain;
  };
  const verify = VERIFY[c.id];

  return (
    <div className="space-y-5">
      <div className="relative w-fit" ref={menu}>
        <button
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="press flex h-11 items-center gap-2 rounded-full border border-line px-4 text-[15px] hover:border-muted"
        >
          <span className="text-muted">{t.install.installIn}</span> <span className="font-semibold">{c.label}</span>
          <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 text-muted" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {open && (
          <ul role="listbox" className="pop absolute z-20 mt-2 w-64 rounded-card border border-line bg-surface p-1 shadow-lg">
            {o.clients.map((x) => (
              <li key={x.id}>
                <button
                  role="option"
                  aria-selected={x.id === clientId}
                  onClick={() => {
                    setClient(x.id);
                    setPicked(null);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-[14px] hover:bg-line"
                >
                  <span className="w-4 text-accent" aria-hidden>
                    {x.id === clientId ? "✓" : ""}
                  </span>
                  <span className="flex-1">{x.label}</span>
                  <span className="text-[12px] text-muted">{x.deeplink ? t.install.oneClick : x.command ? t.install.command : t.install.config}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Where it runs, in plain words; the technical name (npx, Remote (HTTP)) is in the tooltip. Underlined like the top tabs. */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-1">
          <span className="pb-1.5 text-[13px] text-muted">{t.install.method}</span>
          {usable.length > 1 ? (
            <div role="tablist" aria-label={t.install.method} className="flex flex-wrap gap-x-5">
              {usable.map(({ o: x, i }) => (
                <button
                  key={i}
                  role="tab"
                  aria-selected={i === cur.i}
                  title={x.label}
                  onClick={() => setPicked(i)}
                  className={`border-b-2 pb-1 text-[14px] ${i === cur.i ? "border-fg font-semibold text-fg" : "border-transparent text-muted hover:text-fg"}`}
                >
                  {tabLabel(x)}
                </button>
              ))}
            </div>
          ) : (
            <span className="pb-1.5 text-[14px] font-semibold" title={o.label}>
              {tabLabel(o)}
            </span>
          )}
        </div>
        <p className="text-[13px] text-muted">{local ? t.install.aboutLocal : t.install.aboutRemote}</p>
      </div>

      {/* What to have ready, before the button: a program the launch needs, then the keys. */}
      {prepare && (
        <div className="space-y-3 border-t border-line pt-4">
          <h3 className="text-[13px] font-semibold">{t.install.prepare}</h3>
          {tool && (
            <div className="text-[13px]">
              {fmt(t.install.toolNeeded, { tool: tool.name })} ·{" "}
              <a href={tool.url} target="_blank" rel="noopener noreferrer" className="text-muted underline decoration-line underline-offset-2 hover:text-fg">
                {t.install.howToInstall} ↗
              </a>
            </div>
          )}
          {needed.length > 0 && (
            <>
              <KeyList keys={needed} secret={t.item.secret} />
              <p className="text-[12px] text-muted">{fmt(t.install.fillAfter, { client: c.label })}</p>
            </>
          )}
          {optional.length > 0 && (
            <details>
              <summary className="cursor-pointer text-[12px] text-muted">{fmt(t.install.optionalVars, { n: optional.length })}</summary>
              <div className="mt-2">
                <KeyList keys={optional} secret={t.item.secret} />
              </div>
            </details>
          )}
        </div>
      )}

      {/* The other ways sit right above the main action, so they are seen before it rather than after. */}
      <details className="text-[13px] text-muted">
        <summary className="cursor-pointer">{t.install.otherWays}</summary>
        <div className="mt-3 space-y-3">
          {(c.deeplink || c.command) && <Code text={c.snippet} label={fmt(t.install.manualConfig, { file: c.file.path.default })} />}
          <Code text={c.duom} label={t.install.cliBackup} />
          <Code text={o.runs} label={t.install.runsOnLabel} wrap />
        </div>
      </details>

      <div className="space-y-3">
        {highSignals.length > 0 && <p className="text-[13px] text-sev-high">{t.install.highConfirm}</p>}
        {c.deeplink ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={c.deeplink}
              onClick={(e) => !confirmHigh() && e.preventDefault()}
              className="press flex h-11 items-center rounded-full bg-accent px-5 text-[15px] font-semibold text-on-accent hover:opacity-90"
            >
              {fmt(t.install.addTo, { client: c.label })}
            </a>
            <Summary />
          </div>
        ) : (
          <>
            {c.command && <Code text={win ? forWindows(c.command, c.id) : c.command} beforeCopy={confirmHigh} label={t.install.runInTerminal} />}
            {!c.command && <Code text={c.snippet} beforeCopy={confirmHigh} label={fmt(t.install.addToFile, { file: c.file.path.default })} />}
            <Summary />
          </>
        )}
        {verify && (
          <p className="text-[13px] text-muted">
            {rich(t.install[verify.how], { client: c.label, cmd: <code className="font-mono text-[12px] text-fg">{verify.cmd}</code> })}
          </p>
        )}
      </div>

    </div>
  );

  // One quiet line next to the action: nothing to prepare, and whether the package version is pinned (remote servers have none).
  function Summary() {
    const parts = [!prepare && t.install.readyNoKey, local && t.install.pinnedShort].filter(Boolean);
    return parts.length ? (
      <span className="text-[13px] text-muted" title={local ? t.install.pinnedOnly : undefined}>
        {parts.join(" · ")}
      </span>
    ) : null;
  }
}

// The program each local launch needs. DuoM builds these commands itself (lib/install-config.ts launches()), so this is known, not guessed.
const TOOLS: Record<string, { name: string; url: string }> = {
  npx: { name: "Node.js", url: "https://nodejs.org/en/download" },
  uvx: { name: "uv", url: "https://docs.astral.sh/uv/getting-started/installation/" },
  docker: { name: "Docker", url: "https://docs.docker.com/get-started/get-docker/" },
};

// How to see the server is connected, only for tools where the place is known. shortcut: Cursor, LM Studio and Grok
// are left out until their current menu path is checked by hand.
const VERIFY: Record<string, { how: "verifyTerminal" | "verifyInside" | "verifyPalette"; cmd: string }> = {
  "claude-code": { how: "verifyTerminal", cmd: "claude mcp list" },
  codex: { how: "verifyTerminal", cmd: "codex mcp list" },
  gemini: { how: "verifyInside", cmd: "/mcp" },
  vscode: { how: "verifyPalette", cmd: "MCP: List Servers" },
};

const Lock = () => (
  <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);

// Publisher text: only https addresses become links, shown as host and path, marked as leaving the site.
const URL_RE = /(https:\/\/[^\s<>"')]+[^\s<>"').,;:])/;
const linked = (text: string) =>
  text.split(URL_RE).map((p, i) =>
    i % 2 ? (
      <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow ugc" className="underline decoration-line underline-offset-2 hover:text-fg">
        {p.replace(/^https:\/\//, "")} ↗
      </a>
    ) : (
      p
    ),
  );

// Secret values: quiet grey text with a lock (a state, not a button). Yellow and red are for risk signals only.
function KeyList({ keys, secret }: { keys: KeyVar[]; secret: string }) {
  return (
    <ul className="space-y-2">
      {keys.map((k) => (
        <li key={k.name}>
          <div className="flex flex-wrap items-center gap-2">
            <code className="break-all font-mono text-[12px] text-fg">{k.name}</code>
            {k.isSecret && (
              <span className="inline-flex items-center gap-1 text-[12px] text-muted">
                <Lock />
                {secret}
              </span>
            )}
          </div>
          {k.description && <div className="text-[12px] text-muted">{linked(k.description)}</div>}
        </li>
      ))}
    </ul>
  );
}
