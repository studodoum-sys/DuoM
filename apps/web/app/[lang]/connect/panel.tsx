"use client";

import { setClient, useClient } from "@/app/client-pref";
import { Code } from "@/app/code";
import { useI18n } from "@/app/i18n";
import { useSystem } from "@/app/use-system";
import { fmt } from "@/lib/i18n/config";
import { ANTIGRAVITY_MENU, type InstallOption } from "@/lib/install-config";
import { pathOn } from "@/lib/system";

// Pick the tool, then its one action. The choice is the one the install panels remember.
export function ConnectPanel({ clients }: { clients: InstallOption["clients"] }) {
  const { t } = useI18n();
  const id = useClient();
  const system = useSystem();
  const c = clients.find((x) => x.id === id);
  if (!c) return null;
  const file = { file: pathOn(c.file.path, system) };
  return (
    <div className="space-y-6 rounded-card bg-surface p-5 sm:p-6">
      <div role="group" aria-label={t.install.installIn} className="flex flex-wrap gap-2">
        {clients.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setClient(x.id)} className="press chip">
            {x.label}
          </button>
        ))}
      </div>
      {c.deeplink ? (
        <div className="space-y-4">
          <a href={c.deeplink} className="press btn btn-main">
            {fmt(t.install.addTo, { client: c.label })}
          </a>
          <details className="text-[13px] text-muted">
            <summary className="cursor-pointer hover:text-fg">{fmt(t.install.manualConfig, file)}</summary>
            <div className="mt-3">
              <Code text={c.snippet} />
            </div>
          </details>
        </div>
      ) : c.command ? (
        <Code text={c.command} label={t.install.runInTerminal} wrap />
      ) : typeof c.entry?.serverUrl === "string" ? (
        <Code text={c.entry.serverUrl} label={fmt(t.install.pasteAddress, { place: `${ANTIGRAVITY_MENU} > + > Custom` })} wrap />
      ) : (
        <Code text={c.snippet} label={fmt(t.install.addToFile, file)} />
      )}
      {/* Only Claude Code was seen checking by itself (10 of 10, 2026-12-26); Codex did when asked, 0 of 3 when not. */}
      <p aria-live="polite" className="text-pretty text-[14px]">
        {c.id === "claude-code" ? t.connect.self : t.connect.ask}
      </p>
    </div>
  );
}
