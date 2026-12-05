"use client";

import { useEffect, useRef, useState } from "react";
import type { InstallOption, KeyVar } from "@/lib/install-config";
import { Code } from "@/app/code";
import { setClient, useClient } from "@/app/client-pref";
import { useI18n } from "@/app/i18n";
import { fmt } from "@/lib/i18n/config";

// Codex and Grok have no SSE transport: those options are not offered to them.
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative" ref={menu}>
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
        {c.deeplink && (
          <a
            href={c.deeplink}
            onClick={(e) => !confirmHigh() && e.preventDefault()}
            className="press flex h-11 items-center rounded-full bg-accent px-5 text-[15px] font-semibold text-on-accent hover:opacity-90"
          >
            {fmt(t.install.addTo, { client: c.label })}
          </a>
        )}
      </div>

      {usable.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-muted">{t.install.method}</span>
          <div role="tablist" aria-label={t.install.method} className="flex flex-wrap gap-1">
            {usable.map(({ o: x, i }) => (
              <button
                key={i}
                role="tab"
                aria-selected={i === cur.i}
                onClick={() => setPicked(i)}
                className={`press rounded-full px-3 py-1 text-[13px] ${i === cur.i ? "bg-line text-fg" : "text-muted hover:text-fg"}`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {highSignals.length > 0 && <p className="text-[13px] text-sev-high">{t.install.highConfirm}</p>}

      {c.command && <Code text={c.command} beforeCopy={confirmHigh} label={t.install.runInTerminal} />}
      {!c.deeplink && !c.command && <Code text={c.snippet} beforeCopy={confirmHigh} label={fmt(t.install.addToFile, { file: c.file.path.default })} />}

      <div className="rounded-card border border-line bg-surface p-4">
        <h3 className="text-[13px] font-semibold">{t.install.needed}</h3>
        {needed.length ? (
          <>
            <KeyList keys={needed} secret={t.item.secret} />
            <p className="mt-3 text-[12px] text-muted">{fmt(t.install.fillIn, { names: needed.map((k) => k.name).join(", "), client: c.label })}</p>
          </>
        ) : (
          <p className="mt-1 text-[13px] text-muted">{t.install.nothingNeeded}</p>
        )}
        {optional.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-[12px] text-muted">{fmt(t.install.optionalVars, { n: optional.length })}</summary>
            <div className="mt-2">
              <KeyList keys={optional} secret={t.item.secret} />
            </div>
          </details>
        )}
      </div>

      <details className="text-[13px] text-muted">
        <summary className="cursor-pointer">{t.install.otherWays}</summary>
        <div className="mt-3 space-y-3">
          {(c.deeplink || c.command) && <Code text={c.snippet} label={fmt(t.install.manualConfig, { file: c.file.path.default })} />}
          <Code text={c.duom} label={t.install.cliBackup} />
          <Code text={o.runs} label={t.install.runsOnLabel} wrap />
        </div>
      </details>

      <p className="text-[12px] text-muted">{t.install.pinnedOnly}</p>
    </div>
  );
}

const Lock = () => (
  <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);

// Secret values get a grey badge with a lock: yellow and red are for risk signals only.
function KeyList({ keys, secret }: { keys: KeyVar[]; secret: string }) {
  return (
    <ul className="mt-2 space-y-2">
      {keys.map((k) => (
        <li key={k.name}>
          <div className="flex flex-wrap items-center gap-2">
            <code className="break-all font-mono text-[12px] text-fg">{k.name}</code>
            {k.isSecret && (
              <span className="inline-flex items-center gap-1 rounded-[5px] border border-line px-1.5 text-[11px] leading-[18px] text-muted">
                <Lock />
                {secret}
              </span>
            )}
          </div>
          {k.description && <div className="text-[12px] text-muted">{k.description}</div>}
        </li>
      ))}
    </ul>
  );
}
