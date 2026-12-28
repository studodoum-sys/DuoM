// `duom watch`: turns the daily check in Claude Code on and off. The check itself is watch-hook.mjs.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { addHook, HOOK_DIR, recordDir, removeHook, removeItem, writeWithBackup } from "./files.mjs";
import { run, watchDir } from "./watch-hook.mjs";

const FILES = ["watch-hook.mjs", "audit.mjs", "audit-rules.mjs", "mcp-config.mjs", "installed.mjs", "api.mjs"];
const ITEM = "watch";
const here = (ctx = {}) => ({ home: homedir(), cwd: process.cwd(), env: process.env, ...ctx });
const claudeDir = ({ home, env }) => env.CLAUDE_CONFIG_DIR || join(home, ".claude");
const settingsFile = (ctx) => join(claudeDir(ctx), "settings.json");
const settings = (ctx) => (existsSync(settingsFile(ctx)) ? readFileSync(settingsFile(ctx), "utf8") : "");

export const hasClaudeCode = (ctx) => existsSync(claudeDir(here(ctx)));
export const isOn = (ctx) => settings(here(ctx)).includes(HOOK_DIR);

function copyFiles(home) {
  mkdirSync(watchDir(home), { recursive: true });
  for (const f of FILES) copyFileSync(join(dirname(fileURLToPath(import.meta.url)), f), join(watchDir(home), f));
}

// What is there now counts as known, so only new problems are told from here on. {already} when it was on: the copy is renewed.
export async function turnOn(api, ctx) {
  const c = here(ctx);
  if (!hasClaudeCode(c)) throw new Error(`Claude Code was not found on this computer (no ${claudeDir(c)} folder). The daily check works in Claude Code only for now.`);
  const file = settingsFile(c);
  if (isOn(c)) {
    copyFiles(c.home);
    return { already: true, file };
  }
  const next = addHook(settings(c), `node "${c.home.replace(/\\/g, "/")}${HOOK_DIR}watch-hook.mjs"`);
  const known = await run(api, { ...c, baseline: true });
  copyFiles(c.home);
  const meta = { item: ITEM, group: `${ITEM}@${Date.now()}` };
  recordDir(watchDir(c.home), meta, c.home);
  writeWithBackup(file, next, meta, c.home, { kind: "hook" });
  return { already: false, file, known };
}

export function turnOff(ctx) {
  const c = here(ctx);
  const was = isOn(c);
  removeItem(ITEM, c.home);
  // The history can be gone while the hook is still there.
  if (isOn(c)) writeFileSync(settingsFile(c), removeHook(settings(c)));
  rmSync(watchDir(c.home), { recursive: true, force: true });
  return was;
}
