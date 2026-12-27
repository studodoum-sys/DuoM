// Building blocks shared by every language's docs: layout pieces, and the tables generated from the install code,
// so the documented paths can't drift from what the CLI does.
import type { ReactNode } from "react";
import { CLIENTS } from "@/lib/install-config";
import { CLIENT_TARGETS } from "@/lib/item-install";
import { Code } from "@/app/code";

import { ACTION, SITE } from "@/lib/site";
export { SITE };
export const NPX = "npx @duom/cli"; // no version: npx keeps running a saved copy that fits "@1.4", but asks npm for the newest when none is named. The local MCP server below stays pinned.

export type DocsContent = { intro: ReactNode; toc: [string, string][]; body: ReactNode };

// Wraps instead of scrolling sideways, with a copy button.
export const Block = ({ children, label }: { children: string; label?: string }) => <Code text={children} label={label} wrap />;

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 space-y-3 lg:scroll-mt-6">
      <h2 className="text-xl font-semibold">
        <a href={`#${id}`} className="hover:underline">
          {title}
        </a>
      </h2>
      {children}
    </section>
  );
}

export const Muted = ({ children }: { children: ReactNode }) => <p className="text-muted">{children}</p>;
// Long paths may wrap, but only right after a "/": a file or folder name never splits.
const slashBreaks = (c: ReactNode) =>
  typeof c === "string" ? c.split("/").flatMap((part, i, all) => (i < all.length - 1 ? [`${part}/`, <wbr key={i} />] : [part])) : c;
export const C = ({ children }: { children: ReactNode }) => (
  <code className="rounded bg-surface px-1 font-mono text-[13px] text-fg">{slashBreaks(children)}</code>
);
export const H3 = ({ children }: { children: ReactNode }) => <h3 className="pt-2 font-semibold">{children}</h3>;

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-card border border-line">
      {/* Paths wrap only after "/" (see C); the first column (tool or type names) never wraps, and prose keeps a readable width. */}
      <table className="w-full text-left text-[13px] [&_td]:min-w-[7.5rem] [&_td:first-child]:min-w-0 [&_td:first-child]:whitespace-nowrap [&_th]:whitespace-nowrap">
        <thead className="border-b border-line text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} className="px-3 py-2 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// MCP config locations per tool. `how` names the three install methods in the reader's language.
export function McpClientsTable({ head, how }: { head: string[]; how: { deeplink: string; command: string; snippet: string; linux: string } }) {
  return (
    <Table
      head={head}
      rows={CLIENTS.map((x) => ({ ...x, p: x.file.path as { default: string; win32?: string; darwin?: string } })).map((c) => [
        c.label,
        how[c.method],
        <span key={c.id}>
          <C>{c.p.darwin ?? c.p.default}</C>
          {c.p.darwin && (
            <>
              {" "}
              ({how.linux} <C>{c.p.default}</C>)
            </>
          )}
        </span>,
        <C key={`${c.id}w`}>{c.p.win32 ?? c.p.default.replace("~", "%USERPROFILE%")}</C>,
      ])}
    />
  );
}

export function SkillFoldersTable({ head, unsupported, docs }: { head: string[]; unsupported: string; docs: string }) {
  return (
    <Table
      head={head}
      rows={Object.entries(CLIENT_TARGETS).map(([id, t]) => [
        t.label,
        t.skills ? <C key={id}>{t.skills.folder}/&lt;name&gt;/</C> : <span key={id}>{unsupported}</span>,
        t.skills ? <C key={`${id}g`}>{t.skills.global}/&lt;name&gt;/</C> : "",
        <a key={`${id}s`} href={t.source} target="_blank" rel="noopener noreferrer" className="underline">
          {t.label} {docs}
        </a>,
      ])}
    />
  );
}

export function RuleFilesTable({ head, unsupported }: { head: string[]; unsupported: string }) {
  return <Table head={head} rows={Object.entries(CLIENT_TARGETS).map(([id, t]) => [t.label, t.rules ? <C key={id}>{t.rules}</C> : unsupported])} />;
}

// The parts of a skill folder (each language explains them in a list below it).
export const SKILL_TREE = "release-notes/\n├── SKILL.md\n├── scripts/\n│   └── merged-prs.sh\n└── reference.md";
// Anthropic's own introduction to skills (youtube.com/@anthropic-ai), shown with a picture stored on DuoM until played.
export const SKILLS_VIDEO = { id: "fOxC44g8vig", poster: "/duom-skills-video.jpg", title: "Claude Agent Skills Explained", by: "Anthropic" };

export const CLIENT_IDS = CLIENTS.map((c) => c.id).join(", ");

// Code samples are the same in every language (only their labels are translated).
export const SAMPLES = {
  mcpConfig: `{
  "mcpServers": {
    "example-local": {
      "command": "npx",
      "args": ["-y", "@example/mcp-server@1.2.3"],
      "env": { "EXAMPLE_API_KEY": "" }
    },
    "example-remote": {
      "url": "https://mcp.example.com/mcp"
    }
  }
}`,
  agentsMd: `# AGENTS.md

## Commands
- Install: pnpm install
- Test: pnpm test (run before every commit)

## Code style
- TypeScript strict mode, no any.
- Server components by default; add "use client" only when needed.

## Do not
- Edit files in /generated: they are rebuilt by pnpm codegen.`,
  stackMembers: `stack/nextjs-supabase
├── MCP     com.supabase/mcp, io.github.upstash/context7
├── skill   supabase, supabase-postgres-best-practices, vercel-react-best-practices
└── rule    general, nextjs, typescript, supabase`,
  skillMd: "---\nname: release-notes\ndescription: Writes release notes from merged pull requests. Use when the user asks for release notes or a changelog for a version.\n---\n\n# Release notes\n\n1. Run scripts/merged-prs.sh to list the pull requests merged since the last tag.\n2. Group them into Features, Fixes and Other.\n3. Write one plain line per change with its PR number, in the format shown in reference.md.",
  quick: `${NPX} add stack/nextjs-supabase --client claude-code`,
  mcp: `${NPX} add io.github.mongodb-js/mongodb-mcp-server --client cursor
${NPX} add com.stripe/mcp --client codex --option 1`,
  skill: `${NPX} add skill/anthropics/skills/frontend-design --client claude-code
${NPX} add skill/obra/superpowers/test-driven-development --client cursor --global`,
  rule: `${NPX} add rule/nextjs --client codex         # AGENTS.md
${NPX} add rule/supabase --client claude-code  # CLAUDE.md`,
  stack: `${NPX} add stack/nextjs-supabase --client cursor`,
  cli: `${NPX} add <name> [--client <tool>] [--global] [--option N] [--yes] [--allow-high]
${NPX} remove <name>
${NPX} undo
${NPX} check <install command>
${NPX} audit [--all]
${NPX} fix [--yes]
${NPX} diff <package>@<version> [<newer version>]
${NPX} watch [off]
${NPX} mcp`,
  diff: `${NPX} diff tavily-mcp@0.2.9`,
  check: `name: DuoM Check
on:
  pull_request:
    paths:
      - "**/.mcp.json"
      - "**/.cursor/mcp.json"
      - "**/.vscode/mcp.json"
      - "**/.agents/mcp_config.json"
      - "**/.gemini/settings.json"
      - "**/.codex/config.toml"
  schedule:
    - cron: "0 0 * * 1" # every Monday: also catches advisories published after the config last changed
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: ${ACTION}`,
  keys: `curl -H "Authorization: Bearer duom_live_..." "${SITE}/api/v1/items?q=postgres"
export DUOM_API_KEY=duom_live_...   # macOS / Linux
setx DUOM_API_KEY duom_live_...     # Windows`,
  pluginClaude: `claude plugin marketplace add studodoum-sys/DuoM
claude plugin install duom@duom`,
  pluginCodex: `codex plugin marketplace add studodoum-sys/DuoM
codex plugin add duom@duom`,
  remoteClaude: `claude mcp add --transport http duom ${SITE}/mcp --header "Authorization: Bearer duom_live_..."`,
  remoteJson: `{
  "mcpServers": {
    "duom": { "url": "${SITE}/mcp", "headers": { "Authorization": "Bearer duom_live_..." } }
  }
}`,
  remoteVscode: `{
  "servers": {
    "duom": { "type": "http", "url": "${SITE}/mcp", "headers": { "Authorization": "Bearer duom_live_..." } }
  }
}`,
  remoteCodex: `[mcp_servers.duom]
url = "${SITE}/mcp"
bearer_token_env_var = "DUOM_API_KEY"

# codex mcp add duom --url ${SITE}/mcp --bearer-token-env-var DUOM_API_KEY`,
  localClaude: `claude mcp add duom-local -e DUOM_API_KEY=duom_live_... -- npx -y --prefer-online @duom/cli@1.4 mcp`,
  localJson: `{ "mcpServers": { "duom-local": { "command": "npx", "args": ["-y", "--prefer-online", "@duom/cli@1.4", "mcp"], "env": { "DUOM_API_KEY": "duom_live_..." } } } }`,
  rest: `curl "${SITE}/api/v1/items?type=skill&q=testing&sort=popular"
curl "${SITE}/api/v1/install/rule/nextjs?client=claude-code"`,
};
