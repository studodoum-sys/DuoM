// Config file editing with backup and undo. Pure helpers are exported for tests.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { identify, parseConfig, rewritten, serversIn } from "./mcp-config.mjs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export function resolvePath(path, { platform = process.platform, home = homedir(), env = process.env } = {}) {
  const p = path[platform] ?? path.default;
  return p.replace(/^~(?=\/|$)/, home).replace(/%(\w+)%/g, (_, k) => env[k] ?? `%${k}%`);
}

// Adds `name` under `key` in a JSON config. Refuses rather than guessing: invalid JSON (e.g. comments) or an existing entry.
export function addJson(text, key, name, entry) {
  let doc = {};
  if (text && text.trim()) {
    try {
      doc = JSON.parse(text);
    } catch {
      throw new Error("The config file is not plain JSON (it may contain comments). Add the server by hand with the snippet from duom.");
    }
  }
  if (typeof doc !== "object" || doc === null || Array.isArray(doc)) throw new Error("The config file does not hold a JSON object.");
  const table = (doc[key] ??= {});
  if (table[name]) throw new Error(`A server named "${name}" is already configured there. Remove it first.`);
  table[name] = entry;
  return JSON.stringify(doc, null, 2) + "\n";
}

export function addToml(text, name, snippet) {
  // name is already limited to [A-Za-z0-9_-], so it is safe inside a pattern.
  const header = new RegExp('^\\[mcp_servers\\."?' + name + '"?\\]', "m");
  if (text && header.test(text)) throw new Error(`A server named "${name}" is already configured there. Remove it first.`);
  const base = text ? text.replace(/\s*$/, "\n\n") : "";
  return base + snippet + "\n";
}

// The hook of `duom watch` in Claude Code's settings.json. Told apart from the user's own hooks by the folder it runs from.
export const HOOK_DIR = "/.duom/watch/";
export function addHook(text, command) {
  let doc;
  try {
    doc = text?.trim() ? JSON.parse(text) : {};
  } catch {
    throw new Error("Claude Code's settings.json is not plain JSON, so it was left as it is.");
  }
  const lists = doc && typeof doc === "object" && !Array.isArray(doc) && (doc.hooks ??= {});
  const starts = lists && typeof lists === "object" && !Array.isArray(lists) && (lists.SessionStart ??= []);
  if (!Array.isArray(starts)) throw new Error("Claude Code's settings.json does not look as expected, so it was left as it is.");
  starts.push({ matcher: "startup", hooks: [{ type: "command", command, timeout: 10 }] });
  return JSON.stringify(doc, null, 2) + "\n";
}

export function removeHook(text) {
  if (!text.includes(HOOK_DIR)) return text;
  const doc = JSON.parse(text);
  const ours = (h) => h?.command?.includes?.(HOOK_DIR);
  const starts = (doc.hooks?.SessionStart ?? []).flatMap((g) => {
    if (!g.hooks?.some(ours)) return [g];
    const rest = g.hooks.filter((h) => !ours(h));
    return rest.length ? [{ ...g, hooks: rest }] : [];
  });
  if (starts.length) doc.hooks.SessionStart = starts;
  else delete doc.hooks?.SessionStart;
  if (doc.hooks && !Object.keys(doc.hooks).length) delete doc.hooks;
  return JSON.stringify(doc, null, 2) + "\n";
}

// The reverse of addJson / addToml / mergeRule: take out only what duom added, keep everything else as it is now.
export function removeJson(text, key, name) {
  const doc = JSON.parse(text);
  if (!doc?.[key]?.[name]) return text;
  delete doc[key][name];
  if (!Object.keys(doc[key]).length) delete doc[key];
  return JSON.stringify(doc, null, 2) + "\n";
}

// Drops [mcp_servers.<name>] and its sub-tables ([mcp_servers.<name>.env] ...), up to the next other table.
export function removeToml(text, name) {
  const heads = [`[mcp_servers.${name}`, `[mcp_servers."${name}"`];
  const own = (l) => heads.some((h) => l.startsWith(h + "]") || l.startsWith(h + "."));
  const lines = text.split("\n");
  const start = lines.findIndex(own);
  if (start < 0) return text;
  let end = start + 1;
  while (end < lines.length && !(lines[end].startsWith("[") && !own(lines[end]))) end++;
  lines.splice(start, end - start);
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "");
}

export function removeRule(text, name) {
  const open = `<!-- duom:${name} -->`;
  const close = `<!-- /duom:${name} -->`;
  const a = text.indexOf(open);
  const b = text.indexOf(close, a);
  if (a < 0 || b < 0) return text;
  return (text.slice(0, a) + text.slice(b + close.length)).replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "");
}

const stateDir = (home) => join(home, ".duom");
const historyFile = (home) => join(stateDir(home), "history.json");
const readHistory = (home) => (existsSync(historyFile(home)) ? JSON.parse(readFileSync(historyFile(home), "utf8")) : []);

// Writes `next` to `file`, keeping a backup of the old file and a history entry for undo.
// `entry` says what was added ({kind: "json", key, name} | {kind: "toml", name} | {kind: "rule", name} | {kind: "hook"}), so undo
// removes just that and keeps any edits made to the file since. The backup is a safety copy, not what undo uses.
export function writeWithBackup(file, next, meta, home = homedir(), entry = null) {
  const history = readHistory(home);
  const existed = existsSync(file);
  let backup = null;
  if (existed) {
    const dir = join(stateDir(home), "backups");
    mkdirSync(dir, { recursive: true });
    backup = join(dir, `${Date.now()}-${file.replace(/[^\w.-]+/g, "_").slice(-80)}`);
    copyFileSync(file, backup);
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, next);
  history.push({ ...meta, file, backup, entry, created: !existed, at: new Date().toISOString() });
  mkdirSync(stateDir(home), { recursive: true });
  writeFileSync(historyFile(home), JSON.stringify(history, null, 2));
  return backup;
}

// Records a folder duom created (a skill), so undo can remove it.
export function recordDir(dir, meta, home = homedir()) {
  const history = readHistory(home);
  history.push({ ...meta, dir, at: new Date().toISOString() });
  mkdirSync(stateDir(home), { recursive: true });
  writeFileSync(historyFile(home), JSON.stringify(history, null, 2));
}

// Each candidate changes exactly one quoted word. For TOML this also keeps every byte
// outside the part the MCP reader understands, even another list with the same word.
export function changeVersions(file, entry, undo = false) {
  const original = readFileSync(file, "utf8");
  let text = original;
  const toml = entry.format === "toml";
  if (toml && /"""|'''/.test(text)) throw Error("Unsupported multiline string");
  const parse = (s) => parseConfig(entry, s);
  const expected = parse(text);
  const servers = serversIn(entry, text, expected.doc);
  const changed = [], skipped = [];
  for (const change of entry.changes) {
    const { name, where, key } = change;
    const [from, to] = undo ? [change.to, change.from] : [change.from, change.to];
    const server = servers.find((s) => s.name === name && s.where === where)?.server;
    const id = server && identify(server);
    const current = id?.via ?? id;
    // --with and --from can name the same package. Only the launch argument changes identify().
    const index = current?.key !== key ? -1 : server.args.findIndex((arg, i) => {
      if (arg !== from) return false;
      const next = identify({ ...server, args: server.args.with(i, to) });
      const target = next.via ?? next;
      return target.key === key && target.version !== current.version;
    });
    if (index < 0) {
      skipped.push(name);
      continue;
    }
    server.args[index] = to;
    const next = rewritten(text, new Map([[from, to]]), (candidate) => isDeepStrictEqual(parse(candidate), expected));
    if (next === text) throw Error("Could not verify the edit");
    changed.push(change);
    text = next;
  }
  if (!readFileSync(file).equals(Buffer.from(original))) throw Error("File changed or is not UTF-8");
  return { text, changed, skipped };
}

// Returns what was done, for the message.
function undoOne(e) {
  if (e.dir) {
    rmSync(e.dir, { recursive: true, force: true });
    return `removed ${e.dir}`;
  }
  if (!existsSync(e.file)) return `${e.file} is already gone`;
  if (!e.entry) {
    // History written by duom 0.x: no entry record, so the whole-file backup is all there is.
    if (e.backup) copyFileSync(e.backup, e.file);
    else rmSync(e.file, { force: true });
    return e.backup ? `restored ${e.file}` : `removed ${e.file}`;
  }
  if (e.entry.kind === "fix") {
    try {
      const { text, changed, skipped } = changeVersions(e.file, e.entry, true);
      if (changed.length) writeFileSync(e.file, text);
      return `restored ${changed.length} in ${e.file}${skipped.length ? `; left alone (changed since): ${skipped.join(", ")}` : ""}`;
    } catch {
      return `left ${e.file} alone because the changes could not be verified or saved. Backup: ${e.backup}`;
    }
  }
  const text = readFileSync(e.file, "utf8");
  const { kind, key, name } = e.entry;
  const next = kind === "json" ? removeJson(text, key, name) : kind === "toml" ? removeToml(text, name) : kind === "hook" ? removeHook(text) : removeRule(text, name);
  // A file duom created and that now holds nothing else (an @AGENTS.md line counts as nothing) goes away.
  const leftover = kind === "json" || kind === "hook" ? Object.keys(JSON.parse(next)).length : next.replace(/^@AGENTS\.md\s*$/m, "").trim().length;
  if (e.created && !leftover) {
    rmSync(e.file, { force: true });
    return `removed ${e.file}`;
  }
  if (next !== text) writeFileSync(e.file, next);
  return next === text ? `nothing of it left in ${e.file}` : `took it out of ${e.file}`;
}

// The entries of the last add or fix, newest first, without changing anything: what undo would take out.
// Entries from one run share a group (a stack writes several), and are undone together.
export function lastAdd(home = homedir()) {
  const history = readHistory(home);
  const last = history.at(-1);
  if (!last) return null;
  let i = history.length - 1;
  while (i > 0 && last.group && history[i - 1].group === last.group) i--;
  return history.slice(i).reverse();
}

// What undoing one entry will do, in words, before doing it.
export const undoPlan = (e) =>
  e.entry?.kind === "fix" ? `in ${e.file}, restore ${e.entry.changes.map((c) => `${c.name}: ${c.to} -> ${c.from}`).join(", ")} (leave changed arguments alone)` :
  e.dir ? `delete the folder ${e.dir}` : !e.entry ? `put ${e.file} back as it was before` : `take it out of ${e.file}${e.created ? " (the file goes if nothing else is in it)" : ""}`;

// Undo one run, newest entry first.
export function undoLast(home = homedir()) {
  const last = lastAdd(home);
  if (!last) return null;
  const history = readHistory(home);
  const done = last.map((e) => ({ ...e, result: undoOne(e) }));
  writeFileSync(historyFile(home), JSON.stringify(history.slice(0, history.length - last.length), null, 2));
  return done;
}

// Removes one item by name, however long ago it was added. A stack name removes every member that add put in.
export function removeItem(name, home = homedir()) {
  const history = readHistory(home);
  const hit = (e) => e.entry?.kind !== "fix" && (e.item === name || e.group?.startsWith(`${name}@`));
  const done = history.filter(hit).reverse().map((e) => ({ ...e, result: undoOne(e) }));
  writeFileSync(historyFile(home), JSON.stringify(history.filter((e) => !hit(e)), null, 2));
  return done;
}
