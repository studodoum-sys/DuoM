"use client";

import Link from "@/app/lang-link";
import { Fragment } from "react";
import { itemHref } from "@/lib/catalog-params";
import { CLIENTS } from "@/lib/install-config";
import { CLAUDE_PLUGINS, CLAUDE_SKILLS_HELP, CLIENT_TARGETS, duomAdd, ruleBlock } from "@/lib/item-install";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { CLAUDE_APP, setClient, useClaudeApp, useClient } from "./client-pref";
import { Code } from "./code";
import { useI18n } from "./i18n";

// LM Studio reads MCP servers only: no skills or rules.
const TARGETS = CLIENTS.filter((c) => c.id !== "lmstudio");

type Props = { name: string; type: "skill" | "rule" | "stack"; highSignals: string[]; ruleBody?: string; sourceUrl?: string; needs?: { name: string; title: string }[] };

// Install box for skills, rules and stacks: one DUOM CLI command per client, plus the manual way.
export function ItemInstall({ name, type, highSignals, ruleBody, sourceUrl, needs = [] }: Props) {
  const saved = useClient();
  const { t: tr, lang } = useI18n();
  const app = useClaudeApp() && type === "skill";
  const client = TARGETS.find((c) => c.id === saved) ?? TARGETS.find((c) => c.id === "claude-code")!;
  const slug = name.split("/").pop()!;
  const confirmHigh = () =>
    !highSignals.length || window.confirm(fmt(tr.install.confirm, { list: highSignals.map((m) => tr.signals.messages[m] ?? m).join("\n- ") }));
  const t = CLIENT_TARGETS[client.id];
  const skillDir = t?.skills?.folder;
  const ruleFile = t?.rules;
  const ok = type === "skill" ? !!skillDir : type === "rule" ? !!ruleFile : true;
  // Only the path is code; "in your project" stays body text.
  const path = type === "skill" ? `${skillDir}/${slug}/` : type === "rule" ? ruleFile : undefined;
  const needed = needs.map((n, i) => (
    <Fragment key={n.name}>
      {i > 0 && ", "}
      <Link href={itemHref(n.name, "skill")} className="font-medium underline decoration-line underline-offset-2 hover:decoration-fg">
        {n.title}
      </Link>
    </Fragment>
  ));
  const where = path ? rich(tr.install.inProject, { path: <code className="font-mono text-fg">{path}</code> }) : tr.install.eachMember;

  return (
    <div className="space-y-5 rounded-card bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-[14px]">
        <label className="flex flex-wrap items-center gap-3">
          <span className="text-muted">{tr.install.installIn}</span>
          <select
            value={app ? CLAUDE_APP : client.id}
            onChange={(e) => setClient(e.target.value)}
            className="h-10 w-fit rounded-btn bg-bg px-4 text-[14px] font-medium text-fg"
          >
            {type === "skill" && <option value={CLAUDE_APP}>{tr.install.app}</option>}
            {TARGETS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        {type === "skill" && !app && (
          <button type="button" onClick={() => setClient(CLAUDE_APP)} className="text-muted underline underline-offset-4 hover:text-fg">
            {tr.install.appOpen}
          </button>
        )}
      </div>

      {app && (
        <>
          <ol className="list-decimal space-y-3 text-pretty pl-5 text-[14px] leading-relaxed">
            <li>
              <a
                href={`/api/download/${name.split("/").map(encodeURIComponent).join("/")}`}
                download
                onClick={(e) => {
                  if (!confirmHigh()) e.preventDefault();
                }}
                className="press btn btn-main"
              >
                {tr.item.downloadZip}
              </a>
            </li>
            <li>{rich(tr.install.appUpload, { link: <a href={CLAUDE_PLUGINS} target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-2">claude.ai/plugins</a> })}</li>
            <li>{tr.install.appAsk}</li>
          </ol>
          {needs.length > 0 && <p className="text-pretty text-[14px]">{rich(tr.install.appNeeds, { names: needed })}</p>}
          <p className="text-pretty text-[13px] text-muted">
            {tr.install.appNote}{" "}
            <a href={CLAUDE_SKILLS_HELP[lang]} target="_blank" rel="noopener noreferrer" className="text-fg underline underline-offset-2">
              {tr.install.appHelp}
            </a>
          </p>
        </>
      )}
      {!app && saved === "lmstudio" && <p className="text-[13px] text-muted">{fmt(tr.install.lmstudioNote, { client: client.label })}</p>}
      {app ? null : !ok ? (
        <p className="text-[14px] text-muted">
          {fmt(type === "skill" ? tr.install.noPlaceSkills : tr.install.noPlaceRules, { client: client.label })}
        </p>
      ) : (
        <>
          {needs.length > 0 && <p className="text-pretty text-[14px]">{rich(tr.install.needs, { names: needed })}</p>}
          <Code text={duomAdd(name, client.id)} beforeCopy={confirmHigh} label={tr.install.cliLabel} />
          <p className="text-[13px] text-muted">
            {rich(tr.install.writesTo, { where })}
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
      {ok && !app && type === "skill" && sourceUrl && (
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
