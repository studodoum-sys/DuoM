"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ANTIGRAVITY_MENU, forWindows, runsIn, type BundleFile, type InstallOption, type KeyVar, type Launch } from "@/lib/install-config";
import { countStep } from "@/app/step";
import { Code } from "@/app/code";
import { CLAUDE_APP, setClient, useClaudeApp, useClient } from "@/app/client-pref";
import { useI18n } from "@/app/i18n";
import { useSystem } from "@/app/use-system";
import { pathOn } from "@/lib/system";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import type { Dict } from "@/lib/i18n/en";
import type { ClaudeApp } from "@/lib/claude-app";
import { CLAUDE_CONNECTORS_HELP } from "@/lib/item-install";
import { Icon } from "@/app/material-icon";

// Every choice in the panel is one row: its name on the left, the choice on the right. Phones stack them.
const row = "grid gap-x-4 gap-y-2 sm:grid-cols-[104px_minmax(0,1fr)]";
const rowLabel = "text-[14px] text-muted sm:pt-2.5";

// A high signal turns one click into an explicit confirmation.
const agreed = (t: Dict, highSignals: string[], runs: string) =>
  !highSignals.length || window.confirm(fmt(t.install.confirmServer, { list: highSignals.map((m) => t.signals.messages[m] ?? m).join("\n- "), runs }));

// A server that comes as one file has no config to write: Claude Desktop installs the file. One row per file (some makers build
// one for each system).
export function FilePanel({ files, highSignals }: { files: BundleFile[]; highSignals: string[] }) {
  const { t } = useI18n();
  const hashes = files.filter((f) => f.sha256).map((f) => (files.length > 1 ? `${f.sha256}  ${f.file}` : f.sha256));
  return (
    <div className="space-y-6 rounded-card bg-surface p-5 sm:p-6">
      <div className={row}>
        <span className={rowLabel}>{t.install.installIn}</span>
        <p className="text-[14px] font-medium sm:pt-2.5">Claude Desktop</p>
      </div>
      <div className={row}>
        <span className={rowLabel}>{t.install.method}</span>
        <div className="space-y-2">
          <p className="text-[14px] font-medium sm:pt-2.5">{t.install.methodLocal}</p>
          <p className="text-pretty text-[13px] text-muted">{t.install.aboutFile}</p>
        </div>
      </div>
      <div className="space-y-4 border-t border-line pt-5">
        {highSignals.length > 0 && <p className="text-[13px] text-sev-high">{t.install.highConfirm}</p>}
        {files.map((f) => (
          <div key={f.url} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={f.url}
              rel="noopener noreferrer nofollow"
              data-ask={highSignals.length > 0 || undefined}
              onClick={(e) => !agreed(t, highSignals, f.file) && e.preventDefault()}
              aria-label={`${t.install.downloadFile}: ${f.file}`}
              className={files.length > 1 ? "press btn btn-soft btn-sm" : "press btn btn-main"}
            >
              {t.install.downloadFile}
            </a>
            <span className="min-w-0 break-all font-mono text-[12px] text-muted">{f.file}</span>
          </div>
        ))}
        {hashes.length > 0 && (
          <details className="text-[13px] text-muted">
            <summary className="cursor-pointer hover:text-fg">{t.install.fileHash}</summary>
            <div className="mt-3">
              <Code text={hashes.join("\n")} label="SHA-256" wrap />
            </div>
          </details>
        )}
      </div>
    </div>
  );
}

// Pick the tool first, then how the server runs (only the ways that tool supports; the easiest, remote, first),
// then the one action for that pair. What the option needs (env vars or headers) is listed for that option only.
export function InstallPanel({ options, app, highSignals }: { options: InstallOption[]; app: ClaudeApp; highSignals: string[] }) {
  const { t } = useI18n();
  const inApp = useClaudeApp();
  const clientId = useClient();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const usable = options.map((o, i) => ({ o, i })).filter(({ o }) => runsIn(clientId, o.launch));
  const easiest = usable.find(({ o }) => o.launch.type !== "stdio") ?? usable[0];
  const [picked, setPicked] = useState<number | null>(null);
  const own = useSystem();
  const [other, setOther] = useState(false); // the command for the other system, for a server set up on another computer or in WSL
  const win = (own === "win32") !== other;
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

  const clients = (cur?.o ?? options[0])?.clients ?? [];
  const label = inApp ? t.install.app : (clients.find((x) => x.id === clientId)?.label ?? "");
  const choices = [
    { id: CLAUDE_APP, label: t.install.app, how: !app ? "" : app.way === "desktop" ? t.install.config : t.install.oneClick },
    ...clients.map((x) => ({ id: x.id, label: x.label, how: x.deeplink ? t.install.oneClick : x.command ? t.install.command : t.install.config })),
  ];
  const chosen = inApp ? CLAUDE_APP : clientId;
  const picker = (
    <div className={row}>
    <span className={rowLabel}>{t.install.installIn}</span>
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
    <div className="relative w-fit" ref={menu}>
      <button
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        aria-label={`${t.install.installIn} ${label}`}
        className="press flex h-10 items-center gap-2 rounded-btn bg-bg px-4 text-[14px]"
      >
        <span className="font-medium">{label}</span>
        <Icon name="expandMore" size={16} className="text-muted" />
      </button>
      {open && (
        <ul role="listbox" className="pop absolute z-20 mt-2 w-64 rounded-card border border-line bg-surface p-1 shadow-lg">
          {choices.map((x) => (
            <li key={x.id}>
              <button
                role="option"
                aria-selected={x.id === chosen}
                onClick={() => {
                  setClient(x.id);
                  setPicked(null);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-[14px] hover:bg-line"
              >
                <span className="w-4 text-accent" aria-hidden>
                  {x.id === chosen && <Icon name="check" size={16} />}
                </span>
                <span className="flex-1">{x.label}</span>
                <span className="text-[12px] text-muted">{x.how}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
    {!inApp && app && (
      <button type="button" onClick={() => setClient(CLAUDE_APP)} className="text-[14px] text-muted underline underline-offset-4 hover:text-fg">
        {t.install.appOpen}
      </button>
    )}
    </div>
    </div>
  );
  if (!options.length) return null;
  if (inApp)
    return (
      <div className="space-y-6 rounded-card bg-surface p-5 sm:p-6">
        {picker}
        {app ? <AppSteps app={app} o={options[app.i]} highSignals={highSignals} /> : <p className="text-pretty text-[14px] text-muted">{t.install.appNo}</p>}
      </div>
    );
  if (!cur)
    return (
      <div className="space-y-6 rounded-card bg-surface p-5 sm:p-6">
        {picker}
        <p className="text-pretty text-[14px] text-muted">{fmt(t.install.notFor, { client: label })}</p>
      </div>
    );
  const o = cur.o;
  const c = o.clients.find((x) => x.id === clientId)!;
  const file = { file: pathOn(c.file.path, win ? "win32" : own === "win32" ? "linux" : own) };
  const confirmHigh = () => agreed(t, highSignals, o.runs);

  const local = o.launch.type === "stdio";
  const { tool, needed } = toPrepare(o.launch);
  const prepare = !!tool || needed.length > 0;
  // Several local (npx + Docker) or remote (HTTP + SSE) ways: the plain name alone would repeat, so the technical one follows it.
  const tabLabel = (x: InstallOption) => {
    const isLocal = x.launch.type === "stdio";
    const twins = usable.filter(({ o: y }) => (y.launch.type === "stdio") === isLocal).length > 1;
    const plain = isLocal ? t.install.methodLocal : t.install.methodRemote;
    return twins ? `${plain} (${isLocal ? x.label : x.launch.type.toUpperCase()})` : plain;
  };
  const verify = VERIFY[c.id];
  // Antigravity takes a remote server's address in its own window; the file is for the other ways.
  const address = typeof c.entry?.serverUrl === "string" ? c.entry.serverUrl : null;

  return (
    <div className="space-y-6 rounded-card bg-surface p-5 sm:p-6">
      {picker}

      {/* Where it runs, in plain words; the technical name (npx, Remote (HTTP)) is in the tooltip. */}
      <div className={row}>
        <span className={rowLabel}>{t.install.method}</span>
        <div className="space-y-2">
          {usable.length > 1 ? (
            <div role="tablist" aria-label={t.install.method} className="flex w-fit max-w-full flex-wrap rounded-btn bg-bg p-1">
              {usable.map(({ o: x, i }) => (
                <button
                  key={i}
                  role="tab"
                  aria-selected={i === cur.i}
                  title={x.label}
                  onClick={() => setPicked(i)}
                  className={`press h-8 rounded-sm px-3 text-[14px] ${i === cur.i ? "bg-line font-medium text-fg" : "text-muted hover:text-fg"}`}
                >
                  {tabLabel(x)}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[14px] font-medium sm:pt-2.5" title={o.label}>
              {tabLabel(o)}
            </p>
          )}
          <p className="text-[13px] text-muted">{local ? t.install.aboutLocal : t.install.aboutRemote}</p>
        </div>
      </div>

      <Prepare launch={o.launch} fill={c.command && !c.deeplink ? fmt(t.install.fillInCommand, { mark: local ? "=" : ":" }) : fmt(t.install.fillAfter, { client: c.label })} hole={c.command && !c.deeplink ? t.install.holeInCommand : t.install.holeAfter} />

      {/* The other ways sit right above the main action, so they are seen before it rather than after. */}
      <div className="space-y-5 border-t border-line pt-5">
      <details className="text-[13px] text-muted">
        <summary className="cursor-pointer hover:text-fg">{t.install.otherWays}</summary>
        <div className="mt-3 space-y-3">
          <Code text={c.duom} afterCopy={() => countStep("copy")} label={t.install.cliBackup} />
          {(c.deeplink || c.command || address) && <Code text={c.snippet} label={fmt(t.install.manualConfig, file)} />}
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
              className="press btn btn-main"
            >
              {fmt(t.install.addTo, { client: c.label })}
            </a>
            <Summary />
          </div>
        ) : (
          <>
            {c.command && <Code text={win ? forWindows(c.command, c.id) : c.command} beforeCopy={confirmHigh} afterCopy={() => countStep("copy")} label={t.install.runInTerminal} />}
            {c.command && forWindows(c.command, c.id) !== c.command && (
              <button type="button" onClick={() => setOther(!other)} className="block text-[13px] text-muted underline decoration-line underline-offset-2 hover:text-fg">
                {win ? t.install.showUnix : t.install.showWindows}
              </button>
            )}
            {address && <Code text={address} beforeCopy={confirmHigh} afterCopy={() => countStep("copy")} label={fmt(t.install.pasteAddress, { place: `${ANTIGRAVITY_MENU} > + > Custom` })} />}
            {!c.command && !address && <Code text={c.snippet} beforeCopy={confirmHigh} afterCopy={() => countStep("copy")} label={fmt(t.install.addToFile, file)} />}
            {c.id === "antigravity" && !address && <p className="text-pretty text-[13px] text-muted">{fmt(t.install.findFile, { place: `${ANTIGRAVITY_MENU} > Copy Config File Path` })}</p>}
            <Summary />
          </>
        )}
        <p className="text-[13px] text-muted">
          {verify && rich(t.install[verify.how], { client: c.label, cmd: <code className="font-mono text-[12px] text-fg">{verify.cmd}</code> })}{" "}
          <Link href="/errors" prefetch={false} className="whitespace-nowrap underline decoration-line underline-offset-2 hover:text-fg">
            {t.install.notWorking}
          </Link>
        </p>
      </div>
      </div>
    </div>
  );

  // One quiet line next to the action: nothing to prepare, and whether the package version is pinned (remote servers have none).
  function Summary() {
    const parts = [!prepare && (local ? t.install.readyNoKey : t.install.remoteNoKey), local && t.install.pinnedShort].filter(Boolean);
    return parts.length ? (
      <span className="text-[13px] text-muted" title={local ? t.install.pinnedOnly : undefined}>
        {parts.join(" · ")}
      </span>
    ) : null;
  }
}

// The Claude app has no file or command to give on the web: its list, a filled-in form, or (for a server that runs on the
// computer) the settings file of the desktop app.
function AppSteps({ app, o, highSignals }: { app: NonNullable<ClaudeApp>; o: InstallOption; highSignals: string[] }) {
  const { t, lang } = useI18n();
  const local = app.way === "desktop";
  const confirmHigh = () => agreed(t, highSignals, o.runs);
  const steps = "list-decimal space-y-3 text-pretty pl-5 text-[14px] leading-relaxed";
  return (
    <>
      <div className={row}>
        <span className={rowLabel}>{t.install.method}</span>
        <div className="space-y-2">
          <p className="text-[14px] font-medium sm:pt-2.5">{local ? t.install.methodLocal : t.install.methodRemote}</p>
          <p className="text-pretty text-[13px] text-muted">{local ? t.install.appComputer : t.install.aboutRemote}</p>
        </div>
      </div>
      {/* A connector on Claude's own list asks for what it needs by itself. */}
      {app.way !== "listed" && <Prepare launch={o.launch} fill={local ? t.install.appFill : t.install.appKey} hole={t.install.holeAfter} />}
      <div className="space-y-5 border-t border-line pt-5">
        {highSignals.length > 0 && <p className="text-[13px] text-sev-high">{t.install.highConfirm}</p>}
        {local ? (
          <ol className={steps}>
            <li>{t.install.appConfig}</li>
            <li className="space-y-3">
              <p>{t.install.appPaste}</p>
              {/* The same entry as Cursor's: both read "mcpServers". */}
              <Code text={o.clients.find((c) => c.id === "cursor")?.snippet ?? ""} beforeCopy={confirmHigh} afterCopy={() => countStep("copy")} label="claude_desktop_config.json" />
            </li>
            <li>{t.install.appRestart}</li>
          </ol>
        ) : (
          <>
            <ol className={steps}>
              <li>
                <a href={app.href} target="_blank" rel="noopener noreferrer" onClick={(e) => !confirmHigh() && e.preventDefault()} className="press btn btn-main">
                  {app.way === "listed" ? t.install.appOpenList : fmt(t.install.addTo, { client: t.install.app })}
                </a>
              </li>
              {app.way === "address" && o.launch.type !== "stdio" && <li>{rich(t.install.appWarn, { url: <span className="block font-mono text-[13px] font-medium wrap-anywhere">{o.launch.url}</span> })}</li>}
              <li>{app.way === "listed" ? t.install.appConnect : t.install.appAddress}</li>
              <li>{t.install.appAsk}</li>
            </ol>
            <p className="text-pretty text-[13px] text-muted">
              {app.way === "listed" ? t.install.appListed : t.install.appUnlisted}{" "}
              <a href={CLAUDE_CONNECTORS_HELP[lang]} target="_blank" rel="noopener noreferrer" className="text-fg underline underline-offset-2">
                {t.install.appHelp}
              </a>
            </p>
          </>
        )}
      </div>
    </>
  );
}

const toPrepare = (l: Launch) => {
  const inConfig = new Set(l.type === "stdio" ? l.env : l.headers);
  return {
    tool: l.type === "stdio" ? TOOLS[l.command] : undefined,
    needed: l.vars.filter((v) => inConfig.has(v.name)),
    optional: l.vars.filter((v) => !inConfig.has(v.name)),
    holes: l.type === "stdio" ? l.args.filter((a) => /^<[^<>]+>$/.test(a)) : [], // written by argv() in lib/install-config.ts
  };
};

const FOLDER = { win32: "C:/Users/me/Documents", darwin: "/Users/me/Documents", linux: "/home/me/documents" }; // with / also on Windows: \\ has to be written twice in a config
// What to have ready, before the button: a program the launch needs, the places in it for the reader's own value (`hole`), then
// the keys, and where they go (`fill`).
function Prepare({ launch, fill, hole }: { launch: Launch; fill: string; hole: string }) {
  const { t } = useI18n();
  const system = useSystem();
  const { tool, needed, optional, holes } = toPrepare(launch);
  if (!tool && !needed.length && !holes.length) return null;
  return (
    <div className={row}>
      <h3 className={rowLabel}>{t.install.prepare}</h3>
      <div className="min-w-0 space-y-3 sm:pt-2.5">
        {tool && (
          <div className="text-[13px]">
            {fmt(t.install.toolNeeded, { tool: tool.name })} ·{" "}
            <a href={tool.url} target="_blank" rel="noopener noreferrer" className="text-muted underline decoration-line underline-offset-2 hover:text-fg">
              {t.install.howToInstall} ↗
            </a>
          </div>
        )}
        {holes.length > 0 && (
          <p className="text-pretty text-[13px]">
            {rich(hole, { list: <code className="font-mono text-[12px] text-fg wrap-anywhere">{holes.join(", ")}</code> })}
            {holes.some((h) => /dir|folder|path/i.test(h)) && <span className="block text-muted">{fmt(t.install.holeFolder, { path: FOLDER[system] })}</span>}
          </p>
        )}
        {needed.length > 0 && (
          <>
            <KeyList keys={needed} secret={t.item.secret} />
            <p className="text-[12px] text-muted">{fill}</p>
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
    </div>
  );
}

// The program each local launch needs. DuoM builds these commands itself (lib/install-config.ts launches()), so this is known, not guessed.
const TOOLS: Record<string, { name: string; url: string }> = {
  npx: { name: "Node.js", url: "https://nodejs.org/en/download" },
  uvx: { name: "uv", url: "https://docs.astral.sh/uv/getting-started/installation/" },
  docker: { name: "Docker", url: "https://docs.docker.com/get-started/get-docker/" },
};

// How to see the server is connected, only for tools where the place is known. shortcut: Cursor, LM Studio and Grok
// are left out until their current menu path is checked by hand.
const VERIFY: Record<string, { how: "verifyTerminal" | "verifyInside" | "verifyPalette" | "verifyMenu"; cmd: string }> = {
  "claude-code": { how: "verifyTerminal", cmd: "claude mcp list" },
  codex: { how: "verifyTerminal", cmd: "codex mcp list" },
  gemini: { how: "verifyInside", cmd: "/mcp" },
  antigravity: { how: "verifyMenu", cmd: ANTIGRAVITY_MENU },
  vscode: { how: "verifyPalette", cmd: "MCP: List Servers" },
};

const Lock = () => (
  <Icon name="lock" size={13} />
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
