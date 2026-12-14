"use client";

import { useState, useSyncExternalStore } from "react";
import { CLIENTS } from "@/lib/install-config";
import { CLIENT_TARGETS, duomAdd, ruleBlock } from "@/lib/item-install";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { Code } from "./code";
import { useI18n } from "./i18n";

const STORE = "duom.client"; // shared with the MCP install panel: one remembered client for everything
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
// LM Studio reads MCP servers only: no skills or rules.
const TARGETS = CLIENTS.filter((c) => c.id !== "lmstudio");

type Props = { name: string; type: "skill" | "rule" | "stack"; highSignals: string[]; ruleBody?: string; sourceUrl?: string };

// Install box for skills, rules and stacks: one DUOM CLI command per client, plus the manual way.
export function ItemInstall({ name, type, highSignals, ruleBody, sourceUrl }: Props) {
  const saved = useSyncExternalStore(subscribe, () => localStorage.getItem(STORE), () => null);
  const [chosen, setChosen] = useState<string | null>(null);
  const { t: tr } = useI18n();
  const client = TARGETS.find((c) => c.id === (chosen ?? saved)) ?? TARGETS.find((c) => c.id === "claude-code")!;
  const slug = name.split("/").pop()!;
  const confirmHigh = () =>
    !highSignals.length || window.confirm(fmt(tr.install.confirm, { list: highSignals.map((m) => tr.signals.messages[m] ?? m).join("\n- ") }));
  const t = CLIENT_TARGETS[client.id];
  const skillDir = t?.skills?.folder;
  const ruleFile = t?.rules;
  const ok = type === "skill" ? !!skillDir : type === "rule" ? !!ruleFile : true;
  const where =
    type === "skill" ? fmt(tr.install.inProject, { path: `${skillDir}/${slug}/` }) : type === "rule" ? fmt(tr.install.inProject, { path: ruleFile! }) : tr.install.eachMember;

  return (
    <div className="space-y-4">
      <label className="flex flex-wrap items-center gap-2 text-[14px]">
        <span className="text-muted">{tr.install.installFor}</span>
        <select
          value={client.id}
          onChange={(e) => {
            setChosen(e.target.value);
            localStorage.setItem(STORE, e.target.value);
          }}
          className="h-10 rounded-full border border-line bg-bg px-4 text-[15px] text-fg"
        >
          {TARGETS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </label>

      {!chosen && saved === "lmstudio" && <p className="text-[13px] text-muted">{fmt(tr.install.lmstudioNote, { client: client.label })}</p>}
      {!ok ? (
        <p className="rounded-xl border border-line px-4 py-3 text-[14px] text-muted">
          {fmt(type === "skill" ? tr.install.noPlaceSkills : tr.install.noPlaceRules, { client: client.label })}
        </p>
      ) : (
        <>
          <Code text={duomAdd(name, client.id)} beforeCopy={confirmHigh} label={tr.install.cliLabel} />
          <p className="text-[13px] text-muted">
            {rich(tr.install.writesTo, { where: <code className="font-mono text-fg">{where}</code> })}
            {t && (
              <>
                {" "}
                (
                <a href={t.source} target="_blank" rel="noopener noreferrer" className="underline">
                  {fmt(tr.install.whereReads, { client: client.label })}
                </a>
                )
              </>
            )}
            .
            {type === "skill" && (
              <>
                {" "}
                {rich(tr.install.global, { flag: <code className="font-mono text-fg">--global</code>, path: <code className="font-mono">{t?.skills?.global}</code> })}
              </>
            )}
            {type === "rule" && client.id === "claude-code" && (
              <> {tr.install.claudeAgents}</>
            )}
            {type === "rule" && <> {tr.install.ruleBlock}</>}
            {highSignals.length > 0 && <span className="ml-2 text-sev-high">{tr.install.highConfirm}</span>}
          </p>
          <p className="text-[13px] text-muted">
            {rich(tr.bundle.keyNote, {
              link: (
                <a href="/account/keys" className="text-fg underline underline-offset-2">
                  {tr.bundle.keyLink}
                </a>
              ),
            })}
          </p>
        </>
      )}

      {ok && type === "rule" && ruleBody && (
        <details className="text-[13px] text-muted">
          <summary className="cursor-pointer">{fmt(tr.install.manualPaste, { file: ruleFile! })}</summary>
          <div className="mt-3">
            <Code text={ruleBlock(name, ruleBody)} label={ruleFile!} />
          </div>
        </details>
      )}
      {ok && type === "skill" && sourceUrl && (
        <p className="text-[13px] text-muted">
          {rich(tr.install.manualCopy, {
            link: (
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer ugc nofollow" className="text-fg underline">
                {tr.install.githubPinned}
              </a>
            ),
            path: (
              <code className="font-mono text-fg">
                {skillDir}/{slug}/
              </code>
            ),
          })}
        </p>
      )}
    </div>
  );
}
