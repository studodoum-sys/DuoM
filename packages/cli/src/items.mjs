// Turns any DuoM item (MCP server, skill, rule, stack) into install steps: what will change, its risk signals, and apply().
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { describe, installInfo, plan } from "./api.mjs";
import { apply as applyMcp } from "./install.mjs";
import { recordDir, resolvePath, writeWithBackup } from "./files.mjs";

const RAW = "https://raw.githubusercontent.com/";
const MAX_SKILL = 10 * 1024 * 1024;

// File paths come from the API: each must stay inside the skill folder.
export function safeJoin(root, rel) {
  const base = resolve(root);
  const full = resolve(base, rel);
  if (rel.includes("\0") || !full.startsWith(base + sep)) throw new Error(`Refusing a file path outside the skill folder: ${rel}`);
  return full;
}

// Appends a rule block once; the duom markers make a second add fail instead of duplicating it.
export function mergeRule(text, name, block) {
  if (text?.includes(`<!-- duom:${name} -->`)) throw new Error(`${name} is already in that file. Remove its duom block first.`);
  return (text && text.trim() ? text.replace(/\s*$/, "\n\n") : "") + block + "\n";
}

const signalLines = (info, note) => [
  info.signals.length ? "Risk signals:" : `Risk signals: none found (${note}; not a safety guarantee)`,
  ...info.signals.map((s) => `  [${s.severity}] ${s.message} (${s.evidence})`),
];
const highOf = (info) => info.signals.filter((s) => s.severity === "high");

// The chosen tool has no documented place for this type: shown, then skipped, while the rest of a stack goes ahead.
const refused = (info, why) => ({ info, high: [], text: `${info.title} (${info.name}): skipped. ${why}`, apply: async () => { throw new Error(why); } });

function skillStep(info, opts) {
  if (info.skill.error) return refused(info, info.skill.error);
  const dir = opts.global ? join(opts.home, info.skill.folder) : resolve(opts.cwd, info.skill.folder);
  const total = info.skill.files.reduce((n, f) => n + f.size, 0);
  if (total > MAX_SKILL) throw new Error(`${info.name} is ${Math.round(total / 1e6)} MB, over the ${MAX_SKILL / 1e6} MB limit.`);
  return {
    info,
    there: existsSync(dir),
    high: highOf(info),
    text: [`${info.title} (${info.name}) @${info.version}`, `Skill folder: ${dir}`, `Files: ${info.skill.files.length} from GitHub at the checked commit (license included), plus a source notice`, ...signalLines(info, "skill files read by DuoM")].join("\n"),
    async apply(meta) {
      if (existsSync(dir)) throw new Error(`${dir} already exists. Remove it first.`);
      // Download everything before writing anything, so a failed download leaves no half-installed skill.
      const files = await Promise.all(
        info.skill.files.map(async (f) => {
          if (!f.url.startsWith(RAW)) throw new Error(`Unexpected file source: ${f.url}`);
          const res = await fetch(f.url);
          if (!res.ok) throw new Error(`Download failed (${res.status}): ${f.path}`);
          return [safeJoin(dir, f.path), Buffer.from(await res.arrayBuffer())];
        }),
      );
      mkdirSync(dir, { recursive: true });
      recordDir(dir, meta, opts.home);
      for (const [path, body] of files) {
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, body);
      }
      // Where it came from and under which license: the license asks that this travels with the copy.
      if (info.skill.notice) writeFileSync(safeJoin(dir, info.skill.notice.path), info.skill.notice.text);
      return dir;
    },
  };
}

// Claude Code reads CLAUDE.md, and reads AGENTS.md only while there is no CLAUDE.md. So a CLAUDE.md duom creates
// next to an existing AGENTS.md starts with @AGENTS.md (Anthropic's documented import), or AGENTS.md would stop being read.
// And a rule already in AGENTS.md that CLAUDE.md imports is not added again: Claude would read it twice.
export function claudeStart(text, agentsText, name) {
  const imports = text === null ? agentsText !== null : /^@AGENTS\.md\s*$/m.test(text);
  if (imports && agentsText?.includes(`<!-- duom:${name} -->`))
    throw new Error(`${name} is already in AGENTS.md, which CLAUDE.md imports, so Claude Code reads it already.`);
  return text === null && agentsText !== null ? "@AGENTS.md\n" : text;
}

function ruleStep(info, opts) {
  if (info.rule.error) return refused(info, info.rule.error);
  const file = resolve(opts.cwd, info.rule.file);
  const claude = info.rule.file === "CLAUDE.md";
  const agents = resolve(opts.cwd, "AGENTS.md");
  return {
    info,
    high: [],
    text: [`${info.title} (${info.name})`, `Adds one marked block to: ${file} (nothing else in the file changes)`].join("\n"),
    async apply(meta) {
      let text = existsSync(file) ? readFileSync(file, "utf8") : null;
      if (claude) text = claudeStart(text, existsSync(agents) ? readFileSync(agents, "utf8") : null, info.name);
      writeWithBackup(file, mergeRule(text, info.name, info.rule.block), meta, opts.home, { kind: "rule", name: info.name });
      return file;
    },
  };
}

function mcpStep(info, client, opts) {
  const p = plan(info, opts.option ?? 0);
  return { info, high: p.high, blanks: p.blanks, text: describe(info, p, join(resolvePath(p.o.file.path))), apply: async (meta) => applyMcp(info, p, client, meta) };
}

async function step(name, client, opts) {
  const info = await installInfo(name, client);
  if (info.type === "skill") return skillStep(info, opts);
  if (info.type === "rule") return ruleStep(info, opts);
  if (info.type === "mcp" || info.options) return mcpStep(info, client, opts);
  throw new Error(`${name}: DuoM cannot install this type (${info.type}) yet.`);
}

// One step per item; a stack expands to its members, a skill brings the ones it does nothing without (info.needs, already
// complete), except those that are in place.
export async function prepare(name, client, opts) {
  if (!name.startsWith("stack/")) {
    const main = await step(name, client, opts);
    const needed = await Promise.all((main.info.needs ?? []).map((n) => step(n, client, opts)));
    return [main, ...needed.filter((s) => !s.there)];
  }
  const info = await installInfo(name, client);
  const members = info.members.filter((m) => m.available);
  if (!client && members.some((m) => m.type === "mcp"))
    throw new Error(`${info.title} includes MCP servers, which need a client: add --client <cursor|vscode|claude-code|codex|grok|antigravity|gemini>.`);
  return Promise.all(members.map((m) => step(m.name, client, opts)));
}
