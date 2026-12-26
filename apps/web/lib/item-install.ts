// How skills and rules land on disk, per client. MCP servers use lib/install-config.ts. Pure: no DB.
import type { ItemContent } from "@/db/schema";
import type { Locale } from "./i18n/config";

type SkillContent = Extract<ItemContent, { kind: "skill" }>;

// Where each client reads Agent Skills and rules, from its own docs (checked December 2026). A client missing
// here has no documented place, so DUOM refuses rather than writing somewhere it might never read.
// The docs page renders this table, so the two can't drift.
export const CLIENT_TARGETS: Record<string, { label: string; skills?: { folder: string; global: string }; rules?: string; source: string }> = {
  "claude-code": { label: "Claude Code", skills: { folder: ".claude/skills", global: "~/.claude/skills" }, rules: "CLAUDE.md", source: "https://code.claude.com/docs/en/skills" },
  codex: { label: "Codex", skills: { folder: ".agents/skills", global: "~/.agents/skills" }, rules: "AGENTS.md", source: "https://developers.openai.com/codex/skills" },
  cursor: { label: "Cursor", skills: { folder: ".cursor/skills", global: "~/.cursor/skills" }, rules: "AGENTS.md", source: "https://cursor.com/docs/skills" },
  vscode: { label: "VS Code (Copilot)", skills: { folder: ".github/skills", global: "~/.copilot/skills" }, rules: "AGENTS.md", source: "https://code.visualstudio.com/docs/copilot/customization/agent-skills" },
  antigravity: { label: "Antigravity", skills: { folder: ".agents/skills", global: "~/.gemini/config/skills" }, rules: "AGENTS.md", source: "https://antigravity.google/docs/skills/" },
  gemini: { label: "Gemini CLI", skills: { folder: ".gemini/skills", global: "~/.gemini/skills" }, rules: "GEMINI.md", source: "https://geminicli.com/docs/cli/skills/" },
  grok: { label: "Grok Build", source: "https://docs.x.ai/build/features/mcp-servers" }, // MCP only: no documented skills folder or rules file
};
// No client given: the shared Agent Skills folder, read by Codex, Cursor, VS Code, Antigravity and Gemini CLI (not Claude Code).
const DEFAULT_SKILLS = { folder: ".agents/skills", global: "~/.agents/skills" };

export const supports = (client: string, kind: "skills" | "rules") => !client || !!CLIENT_TARGETS[client]?.[kind];
const unsupported = (client: string, what: string) => ({ error: `${CLIENT_TARGETS[client]?.label ?? client} has no documented ${what}, so DUOM won't guess one. Copy the files by hand if you know it works.` });

// Pinned to the imported commit, so what installs is exactly what was checked.
const raw = (c: SkillContent, repoPath: string) =>
  `https://raw.githubusercontent.com/${c.repo}/${c.commit}/${repoPath.split("/").map(encodeURIComponent).join("/")}`;
export const rawUrl = (c: SkillContent, path: string) => raw(c, [c.dir, path].filter(Boolean).join("/"));

export function skillInstall(c: SkillContent, slug: string, client: string, license: string | null) {
  if (!supports(client, "skills")) return unsupported(client, "skills folder");
  const t = CLIENT_TARGETS[client]?.skills ?? DEFAULT_SKILLS;
  const files = c.files.map((f) => ({ path: f.path, size: f.size, url: rawUrl(c, f.path) }));
  // The license must travel with every copy: the repo's own LICENSE when the skill folder has none.
  if (c.licenseFile) files.push({ path: c.licenseFile.split("/").pop()!, size: 0, url: raw(c, c.licenseFile) });
  const notice = [
    `This skill was copied from https://github.com/${c.repo}/tree/${c.commit}/${c.dir}`,
    `License: ${license ?? "see the repository"}${files.some((f) => /^(LICEN[CS]E|COPYING)/i.test(f.path)) ? " (full text in this folder)" : ""}. Copyright stays with its authors.`,
    `Installed with DuoM. Remove with: npx @duom/cli remove ${"skill/" + c.repo.toLowerCase() + "/" + slug}`,
  ].join("\n");
  return {
    folder: `${t.folder}/${slug}`, // inside the project
    globalFolder: `${t.global}/${slug}`, // with --global
    files,
    notice: { path: "DUOM-SOURCE.txt", text: notice + "\n" },
  };
}

// The block `npx @duom/cli add rule/<id>` merges into the rules file; the markers let it be found and removed again.
export const ruleBlock = (name: string, body: string) => `<!-- duom:${name} -->\n${body}\n<!-- /duom:${name} -->`;

export function ruleInstall(name: string, body: string, client: string) {
  if (!supports(client, "rules")) return unsupported(client, "rules file");
  return { file: CLIENT_TARGETS[client]?.rules ?? "AGENTS.md", block: ruleBlock(name, body) };
}

// The Claude app takes a skill as a ZIP, on every plan (support.claude.com, 2026-12-26).
export const CLAUDE_PLUGINS = "https://claude.ai/plugins";
export const CLAUDE_SKILLS_HELP: Record<Locale, string> = {
  en: "https://support.claude.com/en/articles/12512180",
  ko: "https://support.claude.com/ko/articles/12512180",
  ja: "https://support.claude.com/ja/articles/12512180",
  zh: "https://support.claude.com/zh-CN/articles/12512180",
};

export const CLAUDE_CONNECTORS_HELP: Record<Locale, string> = {
  en: "https://support.claude.com/en/articles/11176164",
  ko: "https://support.claude.com/ko/articles/11176164",
  ja: "https://support.claude.com/ja/articles/11176164",
  zh: "https://support.claude.com/zh-CN/articles/11176164",
};

export const duomAdd = (name: string, client?: string) => `npx @duom/cli add ${name}${client ? ` --client ${client}` : ""}`;
