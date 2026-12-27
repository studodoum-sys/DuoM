#!/usr/bin/env node
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { lastAdd, removeItem, undoLast, undoPlan } from "../src/files.mjs";
import { prepare } from "../src/items.mjs";

const CLIENTS = ["cursor", "vscode", "lmstudio", "claude-code", "codex", "grok", "antigravity", "gemini"];
const USAGE = `duom: install MCP servers, skills, rules and stacks with a risk check, backup and undo

  duom add <name> [<name> ...] [--client <${CLIENTS.join("|")}>] [--global] [--option N] [--yes] [--allow-high]

    <name> is what the item's DuoM page shows, for example:
      io.github.owner/repo            MCP server  (needs --client)
      skill/owner/repo/skill-name     skill       -> the tool's skills folder (.claude/skills, .cursor/skills,
                                                   .github/skills, .gemini/skills; .agents/skills for codex, antigravity or no --client)
      rule/nextjs                     rule        -> one marked block in AGENTS.md (CLAUDE.md for claude-code,
                                                   GEMINI.md for gemini); the rest of the file is left alone
      stack/nextjs-supabase           stack       -> every member above (needs --client if it has MCP servers)
    Several names install together as one bundle: one question, one undo.

    --global      skills: install into your home folder, for every project
    --option N    MCP servers: pick another install option (npx, Docker, remote ...); one name only
    --yes         skip the "Install?" question (high risk signals still ask)
    --allow-high  install despite high risk signals without asking

  duom remove <name>   take out one item you added (a stack name removes its members);
                       rules and MCP entries come out of the file, the rest of it stays as it is now
  duom undo [--yes]    show and reverse the last add or fix, including all files changed together
                       after you confirm; the history is per computer, so check the folder it names
  duom check <install command>
                       look at a server before you install it: paste the command from its page as it is
                       (claude mcp add ..., npx ..., docker run ..., or the server's address). Nothing is
                       installed or run. Exits with 1 when it finds a high risk
  duom audit [--all]   check the MCP servers already set up in your AI tools (Claude Code, Claude Desktop,
                       Cursor, VS Code, Windsurf, Antigravity, Gemini CLI, LM Studio, Codex, Grok Build;
                       this folder's project files too) for risk signals and known vulnerabilities. Reads only.
                       --all shows the details of every server
  duom fix [--yes]     show and change versions with known problems after one confirmation
                       --yes skips the question. Use duom undo to put the versions back
  duom diff <package>[@<version>] [<newer version>]
                       what changed in an npm or PyPI package's code before you update: new addresses, programs,
                       files and tools (diff tavily-mcp@0.2.9, diff mcp-server-git==0.6.2). Nothing is run.
                       Exits with 1 when the newer version has a new high risk
  duom watch           check them once a day when Claude Code starts, and tell you only about new problems.
                       Adds one hook to Claude Code's settings.json; duom watch off takes it out
  duom mcp      run the local MCP server (stdio) so an agent can install, or run a server and use it
                right away, with your approval (keys for those: ~/.duom/keys.env, NAME=value)

  DUOM_API_URL  another DuoM site, e.g. a self-hosted one (http://localhost:3000 while developing)
  DUOM_API_KEY  optional API key for higher rate limits`;

const { version } = createRequire(import.meta.url)("../package.json");

async function ask(question) {
  if (!process.stdin.isTTY) return "";
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const a = await rl.question(question);
  rl.close();
  return a.trim().toLowerCase();
}

async function add(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      client: { type: "string" },
      global: { type: "boolean" },
      option: { type: "string", default: "0" },
      yes: { type: "boolean" },
      "allow-high": { type: "boolean" },
    },
  });
  const names = [...new Set(positionals)];
  if (!names.length || (values.client && !CLIENTS.includes(values.client))) throw new Error(USAGE);
  // Option numbers differ per server, so one --option can't mean the same thing for several.
  if (names.length > 1 && values.option !== "0") throw new Error("--option works with one name at a time.");
  const opts = { cwd: process.cwd(), home: homedir(), global: values.global, option: Number(values.option) };
  const steps = [];
  const seen = new Set();
  for (const n of names) {
    // A stack and a name given beside it can share members: install each item once.
    for (const s of await prepare(n, values.client ?? "", opts)) {
      if (seen.has(s.info.name)) continue;
      seen.add(s.info.name);
      steps.push(s);
    }
  }
  console.log(steps.map((s) => s.text).join("\n\n"));
  console.log("");

  // High signals always need a typed "yes"; --yes alone does not skip them.
  const high = steps.flatMap((s) => s.high);
  if (high.length && !values["allow-high"]) {
    if ((await ask(`HIGH risk signals above (${high.length}). Type "yes" to install anyway: `)) !== "yes") throw new Error("Cancelled.");
  } else if (!values.yes && (await ask(`Install${steps.length > 1 ? ` ${steps.length} items` : ""}? [y/N] `)) !== "y") {
    throw new Error(process.stdin.isTTY ? "Cancelled." : "No terminal to confirm in. Re-run with --yes after reading the details above.");
  }

  const group = `${names.join("+")}@${Date.now()}`;
  let failed = 0;
  for (const s of steps) {
    try {
      const where = await s.apply({ item: s.info.name, version: s.info.version, client: values.client ?? null, group, cwd: process.cwd() });
      console.log(`Added ${s.info.title} -> ${where}`);
      // The registry rarely says whether a key is required (Context7 runs without one), so don't claim either way.
      if (s.blanks?.length) console.log(`  Left empty in that file: ${s.blanks.join(", ")}. Fill it in if the server asks for it.`);
    } catch (e) {
      failed++;
      console.log(`Skipped ${s.info.title}: ${e.message}`);
    }
  }
  if (failed === steps.length) throw new Error("Nothing was installed.");
  console.log(`Undo with: npx @duom/cli undo   (or later: npx @duom/cli remove ${names.length > 1 ? "<name>" : names[0]})`);
}

// Windows paths come with either slash and any case.
const sameDir = (a, b) => (process.platform === "win32" ? resolve(a).toLowerCase() === resolve(b).toLowerCase() : resolve(a) === resolve(b));

// The history is per computer, not per folder: undo shows what it will take out, and where, before doing anything.
async function undo(args) {
  const { values } = parseArgs({ args, options: { yes: { type: "boolean" } } });
  const last = lastAdd();
  if (!last) return console.log("Nothing to undo.");
  const first = last.at(-1);
  const where = first.cwd ? ` in ${first.cwd}` : "";
  const fixing = first.entry?.kind === "fix";
  console.log(`The last ${fixing ? "fix" : "add"} (${first.at?.slice(0, 16).replace("T", " ") ?? "time unknown"} UTC${where})${fixing ? "" : " put in"}:`);
  for (const e of last) console.log(`  ${e.item ?? e.server}: ${undoPlan(e)}`);
  if (first.cwd && !sameDir(first.cwd, process.cwd())) console.log(`\nNote: that was done from another folder, not this one (${process.cwd()}).`);
  console.log("");
  if (!values.yes && (await ask("Undo it? [y/N] ")) !== "y")
    throw new Error(process.stdin.isTTY ? "Cancelled. Nothing was changed." : "No terminal to confirm in. Re-run with --yes after reading the list above.");
  console.log(undoLast().map((e) => `Undid ${e.item ?? e.server}: ${e.result}`).join("\n"));
}

// Something moves while DuoM answers. Only on a real terminal, and on stderr, so piped output stays clean.
async function moving(work) {
  const { COLOR } = await import("../src/audit.mjs");
  const live = process.stderr.isTTY;
  let step = "";
  let n = 0;
  const draw = () => process.stderr.write(`\r\x1b[2K\x1b[${COLOR.accent}m${"|/-\\"[n++ % 4]}\x1b[0m ${step}`.slice(0, (process.stderr.columns || 80) + 15));
  const timer = live && setInterval(draw, 90);
  try {
    return await work((s) => ((step = s), live && draw()));
  } finally {
    clearInterval(timer);
    if (live) process.stderr.write("\r\x1b[2K");
  }
}

async function watch(args) {
  const { turnOff, turnOn } = await import("../src/watch.mjs");
  if (args[0] === "off") return console.log(turnOff() ? "Turned off. The hook is out of Claude Code's settings and the copy in ~/.duom/watch is deleted." : "It was not on. Nothing was changed.");
  if (args.length) throw new Error("Usage: duom watch        turn the daily check on\n       duom watch off    turn it off");
  const { api } = await import("../src/api.mjs");
  const { already, file, known } = await moving((onStep) => (onStep("Checking what you have now"), turnOn(api)));
  if (already) return console.log("The daily check is already on. Its copy in ~/.duom/watch is now the version you just ran.\nTurn it off with: npx @duom/cli watch off");
  console.log(`
The daily check is on.

When Claude Code starts, once a day in each folder, your MCP servers are checked. You see a message only when there is
a new problem. ${known ? `The ${known === 1 ? "problem" : `${known} problems`} you have now will not be repeated: npx @duom/cli audit shows ${known === 1 ? "it" : "them"}.` : "There is no problem to show right now."}

  Changed:   ${file} (one hook added, the rest left as it was)
  It runs:   a copy in ~/.duom/watch, which never downloads or updates itself
  It sends:  package names, versions and server addresses. Never keys, file paths or settings.
  Turn off:  npx @duom/cli watch off
`);
}

const [cmd, ...rest] = process.argv.slice(2);
try {
  if (cmd === "add") await add(rest);
  else if (cmd === "undo") await undo(rest);
  else if (cmd === "fix") {
    const { api } = await import("../src/api.mjs");
    const { fix } = await import("../src/fix.mjs");
    const { values } = parseArgs({ args: rest, options: { yes: { type: "boolean" } } });
    process.exitCode = await fix(api, { yes: values.yes, tty: process.stdin.isTTY, ask });
  } else if (cmd === "audit") {
    const { audit, looks } = await import("../src/audit.mjs");
    const { api } = await import("../src/api.mjs");
    const { hasClaudeCode, isOn } = await import("../src/watch.mjs");
    const tip = hasClaudeCode() && !isOn() ? "To be told when a new problem appears, run once: npx @duom/cli watch" : "";
    console.log((await moving((onStep) => audit(api, { ...looks(), all: rest.includes("--all"), version, tip, onStep }))).text);
  } else if (cmd === "check") {
    if (!rest.length) throw new Error("Usage: duom check <install command>\n\n  npx @duom/cli check claude mcp add playwright npx @playwright/mcp@latest");
    const { check, looks } = await import("../src/audit.mjs");
    const { api } = await import("../src/api.mjs");
    const { text, high } = await moving((onStep) => (onStep("Checking the command"), check(api, rest, { ...looks(), version })));
    console.log(text);
    if (high) process.exitCode = 1;
  } else if (cmd === "diff") {
    const { diff } = await import("../src/diff.mjs");
    const { looks } = await import("../src/audit.mjs");
    const { api } = await import("../src/api.mjs");
    const { text, high } = await moving((onStep) => (onStep("Reading both versions"), diff(api, rest, looks())));
    console.log(text);
    if (high) process.exitCode = 1;
  } else if (cmd === "watch") await watch(rest);
  else if (cmd === "remove") {
    if (!rest[0]) throw new Error("Usage: duom remove <name>");
    const done = removeItem(rest[0]);
    console.log(done.length ? done.map((e) => `Removed ${e.item}: ${e.result}`).join("\n") : `duom has no record of adding ${rest[0]} on this computer.`);
  } else if (cmd === "mcp") await (await import("../src/mcp.mjs")).serve();
  else console.log(USAGE);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
