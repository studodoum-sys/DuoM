#!/usr/bin/env node
import { homedir } from "node:os";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { removeItem, undoLast } from "../src/files.mjs";
import { prepare } from "../src/items.mjs";

const CLIENTS = ["cursor", "vscode", "lmstudio", "claude-code", "codex", "grok", "gemini"];
const USAGE = `duom: install MCP servers, skills, rules and stacks with a risk check, backup and undo

  duom add <name> [<name> ...] [--client <${CLIENTS.join("|")}>] [--global] [--option N] [--yes] [--allow-high]

    <name> is what the item's DuoM page shows, for example:
      io.github.owner/repo            MCP server  (needs --client)
      skill/owner/repo/skill-name     skill       -> the tool's skills folder (.claude/skills, .cursor/skills,
                                                   .github/skills, .gemini/skills; .agents/skills for codex or no --client)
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
  duom undo            remove whatever the last add put in (a whole stack at once)
  duom mcp      run the local MCP server (stdio) so an agent can install, or run a server and use it
                right away, with your approval (keys for those: ~/.duom/keys.env, NAME=value)

  DUOM_API_URL  another DuoM site, e.g. a self-hosted one (http://localhost:3000 while developing)
  DUOM_API_KEY  optional API key for higher rate limits`;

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
      const where = await s.apply({ item: s.info.name, version: s.info.version, client: values.client ?? null, group });
      console.log(`Added ${s.info.title} -> ${where}`);
      // The registry rarely says whether a key is required (Context7 runs without one), so don't claim either way.
      if (s.blanks?.length) console.log(`  Left empty in that file: ${s.blanks.join(", ")}. Fill it in if the server asks for it.`);
    } catch (e) {
      failed++;
      console.log(`Skipped ${s.info.title}: ${e.message}`);
    }
  }
  if (failed === steps.length) throw new Error("Nothing was installed.");
  console.log(`Undo with: npx @duom/cli@1 undo   (or later: npx @duom/cli@1 remove ${names.length > 1 ? "<name>" : names[0]})`);
}

const [cmd, ...rest] = process.argv.slice(2);
try {
  if (cmd === "add") await add(rest);
  else if (cmd === "undo") {
    const done = undoLast();
    console.log(done ? done.map((e) => `Undid ${e.item ?? e.server}: ${e.result}`).join("\n") : "Nothing to undo.");
  } else if (cmd === "remove") {
    if (!rest[0]) throw new Error("Usage: duom remove <name>");
    const done = removeItem(rest[0]);
    console.log(done.length ? done.map((e) => `Removed ${e.item}: ${e.result}`).join("\n") : `duom has no record of adding ${rest[0]} on this computer.`);
  } else if (cmd === "mcp") await (await import("../src/mcp.mjs")).serve();
  else console.log(USAGE);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
