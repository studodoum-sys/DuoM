// `duom audit`: finds the MCP servers already set up in this computer's AI tools, works out which package or address each
// one runs, and asks DuoM for their risk signals. Reads config files only; changes nothing. Pure helpers are exported for tests.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { RULES } from "./audit-rules.mjs";
import { installedPackage, SEND_FROM } from "./installed.mjs";
import { canPin, coverage, fromCommand, goodVersion, identify, lookup, pinned, serversIn, signalsFor, sinceMaker, specOf, withVersion } from "./mcp-config.mjs";
export * from "./mcp-config.mjs";

// Where each tool keeps its MCP servers. scope "project" files live in the folder you run audit in and often go into git.
export function configFiles({ home = homedir(), cwd = process.cwd(), platform = process.platform, env = process.env } = {}) {
  const appData = platform === "win32" ? (env.APPDATA ?? join(home, "AppData", "Roaming")) : platform === "darwin" ? join(home, "Library", "Application Support") : join(home, ".config");
  return [
    { tool: "Claude Code", file: join(env.CLAUDE_CONFIG_DIR || home, ".claude.json"), format: "claude", key: "mcpServers", scope: "user" },
    { tool: "Claude Code", file: join(cwd, ".mcp.json"), format: "json", key: "mcpServers", scope: "project" },
    { tool: "Claude Desktop", file: join(appData, "Claude", "claude_desktop_config.json"), format: "json", key: "mcpServers", scope: "user" },
    { tool: "Cursor", file: join(home, ".cursor", "mcp.json"), format: "json", key: "mcpServers", scope: "user" },
    { tool: "Cursor", file: join(cwd, ".cursor", "mcp.json"), format: "json", key: "mcpServers", scope: "project" },
    { tool: "VS Code", file: join(appData, "Code", "User", "mcp.json"), format: "json", key: "servers", scope: "user" },
    { tool: "VS Code", file: join(cwd, ".vscode", "mcp.json"), format: "json", key: "servers", scope: "project" },
    { tool: "Windsurf", file: join(home, ".codeium", "windsurf", "mcp_config.json"), format: "json", key: "mcpServers", scope: "user" },
    { tool: "Antigravity", file: join(home, ".gemini", "config", "mcp_config.json"), format: "json", key: "mcpServers", scope: "user" },
    { tool: "Antigravity", file: join(cwd, ".agents", "mcp_config.json"), format: "json", key: "mcpServers", scope: "project" },
    { tool: "Gemini CLI", file: join(home, ".gemini", "settings.json"), format: "json", key: "mcpServers", scope: "user" },
    { tool: "Gemini CLI", file: join(cwd, ".gemini", "settings.json"), format: "json", key: "mcpServers", scope: "project" },
    { tool: "LM Studio", file: join(home, ".lmstudio", "mcp.json"), format: "json", key: "mcpServers", scope: "user" },
    { tool: "Codex", file: join(home, ".codex", "config.toml"), format: "toml", scope: "user" },
    { tool: "Codex", file: join(cwd, ".codex", "config.toml"), format: "toml", scope: "project" },
    { tool: "Grok Build", file: join(home, ".grok", "config.toml"), format: "toml", scope: "user" },
    // Windows gives an app from the Microsoft Store its own copy of the Roaming folder. Last: /check pairs the systems by place.
    ...(platform === "win32" ? [{ tool: "Claude Desktop", file: join(env.LOCALAPPDATA ?? join(home, "AppData", "Local"), "Packages", "Claude_pzs8sxrjxfjjc", "LocalCache", "Roaming", "Claude", "claude_desktop_config.json"), format: "json", key: "mcpServers", scope: "user" }] : []),
  ];
}

// Everything audit found, without asking DuoM: [{tool, file, scope, where, name, server, id}]. id.installed: the package of a
// program that is already on this disk.
export function collect(ctx = {}) {
  const found = [];
  const problems = [];
  const seen = new Set();
  for (const cfg of configFiles(ctx)) {
    // Run from the home folder, a project file and the user file are the same file.
    if (seen.has(cfg.file) || !existsSync(cfg.file)) continue;
    seen.add(cfg.file);
    try {
      for (const s of serversIn(cfg, readFileSync(cfg.file, "utf8"))) {
        if (!s.server || typeof s.server !== "object") continue;
        const id = identify(s.server);
        const installed = id.local && installedPackage(s.server, ctx);
        if (installed) Object.assign(id, { installed }, (ctx.now ?? Date.now()) >= SEND_FROM && { local: undefined, key: installed.key, version: installed.version });
        found.push({ ...cfg, ...s, id });
      }
    } catch (e) {
      problems.push(`${cfg.file}: could not read it (${e.message.split("\n")[0]})`);
    }
  }
  return { found, problems };
}

// -1, 0 or 1; null when either is not a plain x.y.z, so nothing is guessed about tags like "0.3" or "1.0.0-beta".
export function compareVersions(a, b) {
  const [x, y] = [a, b].map((v) => /^\d+\.\d+\.\d+$/.test(v ?? "") && v.split(".").map(Number));
  if (!x || !y) return null;
  const i = x.findIndex((n, j) => n !== y[j]);
  return i < 0 ? 0 : Math.sign(x[i] - y[i]);
}

// Does DuoM know a newer good version than the one written there?
export const behind = (f, r) => compareVersions(f.id.version, goodVersion(f, r.item)) === -1;

// The version to name when a problem or an update is told. The site picks it, as for "Pin versions" on /check: out for at
// least 7 days with no known problem, or sooner when only a newer one fixes the problem. Sets f.pin, and f.viaPin for
// mcp-remote: null when there is none to recommend, left out when DuoM did not answer. Sends only names and versions that lookup has sent.
// also: which servers to ask about besides those with a known problem.
export async function recommend(api, found, results, also = () => false) {
  const query = ({ key, version }) => JSON.stringify({ key, version });
  const asks = found.flatMap((f, i) => [
    ...(/^(npm|pypi):/.test(f.id.key ?? "") && results[i] && (results[i].vulns?.length || also(f, results[i])) ? [[query(f.id), f, "pin"]] : []),
    ...(f.viaAnswer?.vulns?.length ? [[query(f.id.via), f, "viaPin"]] : []),
  ]);
  const keys = [...new Set(asks.map(([key]) => key))];
  for (let i = 0; i < keys.length; i += 50) {
    const part = keys.slice(i, i + 50);
    const answer = await api("/api/v1/pins", { servers: part.map((q) => JSON.parse(q)) }).catch(() => null);
    for (const [key, f, field] of asks) {
      const index = part.indexOf(key);
      if (index < 0 || !Array.isArray(answer?.results) || answer.results.length !== part.length) continue;
      const a = answer.results[index];
      if (a?.error) continue;
      if (a?.state === "none") f[field] = null;
      // It goes into a command to copy, so nothing but a version is taken.
      else if (a?.state === "ok" && typeof a.pin?.version === "string" && /^v?\d[\w.+!-]*$/.test(a.pin.version)) f[field] = { ...a.pin, gains: a.gains };
    }
  }
  return new Set(asks.filter(([, f, field]) => f[field] === undefined).map(([, f]) => f));
}

const outFor = (at) => {
  const days = Math.floor((Date.now() - at) / 86_400_000);
  return `out for ${days > 0 ? plural(days, "day") : "less than a day"}`;
};

// The pinned version, or the mcp-remote one, that has only just come out. The site decides what is too new.
const justOut = (f, r) => [[r, ""], [f.viaAnswer, "mcp-remote "]].filter(([a]) => a?.recent).map(([a, name]) => `${name}${a.version} has been ${outFor(Date.parse(a.recent))}`);

// ", published 62 days ago" after a line about an advisory that only its maker has published; nothing on its first day.
export function publishedAgo(since) {
  const days = since ? Math.floor((Date.now() - Date.parse(since.at)) / 86_400_000) : 0;
  return days > 0 ? `, ${since.many ? "the oldest " : ""}published ${plural(days, "day")} ago` : "";
}

const noReplacement = (pin) => ["Fix", pin === null
  ? "No version to recommend was found. Stop using it until a replacement is verified."
  : "DuoM could not verify a replacement. Stop using this version and check again later."];
// Some advisories are only on their maker's repository, where OSV has no page: duom.cloud knows which.
export const advisory = (id) => (id.startsWith("GHSA-") ? "https://duom.cloud/advisory/" : "https://osv.dev/vulnerability/") + id;
export const malwareAdvice = (name) => `Remove "${name}" now. If it ever ran, replace the passwords and keys it could reach.`;

export function versionFix(f, r) {
  const { key, version } = f.id.via ?? f.id;
  const answer = f.id.via ? f.viaAnswer : r;
  const pin = f.id.via ? f.viaPin : f.pin;
  if (!version || !answer?.vulns?.length || !pin || pin.version === version || answer.vulns.some((v) => v.startsWith("MAL-"))) return;
  const from = specOf(f.server, key);
  if (!from || !(from.endsWith("@" + version) || from.endsWith("==" + version))) return;
  return { name: f.name, where: f.where, key, from, to: withVersion(from, key, pin.version) };
}

const KNOWN = ["Known security problem", "Attackers can read how to use it."];

// What is wrong with one server, worst first, for `report`, `check` and the daily watch: [{level, title, why, notes: [[label, text]]}]. Low and info signals are not in it.
export function findings(f, r, sig) {
  const to = f.pin?.version === f.id.version ? undefined : f.pin?.version;
  // As written in the file ("Zotero_MCP==0.18.1"), so it can be found with a search.
  const from = f.id.version && ((f.server.args ?? []).map(String).find((a) => a.endsWith(`@${f.id.version}`) || a.endsWith(`==${f.id.version}`)) ?? f.id.version);
  const change = to && from && ["Fix", f.id.installed ? `Update the installed ${f.id.installed.name} from ${from} to ${to}` : `Change ${from} to ${from.slice(0, -f.id.version.length)}${to}`];
  const out = [];
  for (const s of sig) {
    const level = s.severity === "high" ? "high" : "medium";
    const source = ["Source", s.makerOnly && `${s.makerOnly === "all" ? "The maker's own advisory, not on OSV (the public list) yet" : `${s.makerOnly} of its advisories ${s.makerOnly === 1 ? "is" : "are"} not on OSV (the public list) yet, only on its maker's page`}${publishedAgo(s.makerSince)}`];
    const add = ([title, why], ...notes) => out.push({ level, title, why, notes: [...notes, source].filter(([, text]) => text) });
    if (s.ruleId === "local.vuln") {
      const bad = r.vulns.find((v) => v.startsWith("MAL-"));
      const more = ["Read more", advisory(bad ?? r.vulns[0])];
      if (bad) add(["Malware", `Version ${r.version} was made to do harm.`], ["Fix", malwareAdvice(f.name)], more);
      else add(KNOWN, change || noReplacement(f.pin), more);
    } else if (s.severity !== "high" && s.severity !== "medium") continue;
    else if (s.ruleId === "local.remote-vuln") {
      const version = f.viaAnswer.version;
      const fix = f.viaPin?.version && f.viaPin.version !== version
        ? ["Fix", `Change mcp-remote@${version} to mcp-remote@${f.viaPin.version}`]
        : noReplacement(f.viaPin);
      add([KNOWN[0], "mcp-remote, which connects to this server, can be attacked."], fix, ["Read more", advisory(f.viaAnswer.vulns[0])]);
    } else if (s.ruleId === "local.key") add(["Secret key in a project file", "If this file gets to GitHub, others can use your key."], ["Fix", `Move ${s.evidence} to an environment variable. If you shared the file, replace the key.`]);
    else if (s.ruleId.startsWith("local.open-")) add(RULES[s.ruleId], ["Fix", `Change ${s.evidence} to only the folder it needs`]);
    else if (s.ruleId === "local.withdrawn") add(RULES[s.ruleId], ["Fix", "Look for the server its maker offers now, and change to that one."], ["Read more", s.evidence]);
    else add(RULES[s.ruleId] ?? [s.message, ""], ["Fix", "Read the page before you use it again. If you don't trust who made it, remove it."], ["Read more", r?.item?.url ?? (r?.release?.vulns?.[0] && advisory(r.release.vulns[0]))]);
  }
  if (change && !r?.vulns?.length && compareVersions(f.id.version, to) === -1) out.push({ level: "update", title: "Update available", why: `You use ${f.id.version}, DuoM recommends ${to} (${outFor(f.pin.at)}).`, notes: [change, ["What changed", `npx @duom/cli diff ${f.id.key}@${f.id.version} ${to}`]] });
  return out;
}

const WHY = { private: "its address may hold a personal key", local: "a program on this computer that DuoM can't look up", failed: "DuoM did not answer", unlisted: "not in DuoM's list" };
// Report coverage even when a warning or an update takes the main line.
export function stateOf(f, r, sig, hasFindings) {
  const low = sig.find((s) => s.severity === "low");
  const { level, why, version, missed } = coverage(f, r);
  const state = level === "full"
    ? low ? `no big problems, ${(RULES[low.ruleId]?.[0] ?? low.message).toLowerCase()}` : "no problems found"
    : missed ? `partly checked: ${missed} itself was not checked`
    : level === "part" && !version ? `partly checked: checked mcp-remote@${f.id.via.version}, but not the server (${WHY[why]})`
    : level === "part" && hasFindings ? `partly checked: only version ${version} was checked for known vulnerabilities`
    : level === "part" ? `partly checked: no known security problems in ${version === f.id.version ? "" : "its newest version, "}${version}` : `not checked: ${why === "local" && f.id.installed ? `installed on this computer as ${f.id.installed.name} ${f.id.installed.version}` : WHY[why]}`;
  return { full: level === "full", state };
}

// accent is the pale yellow of the moving mark in bin/duom.mjs. Everything else is one of the terminal's own colors, so it can
// be read on a light background too.
export const COLOR = { high: "1;31", medium: "1;33", update: "1;36", ok: "1;32", bold: "1", dim: "2", accent: "38;5;229" };

// How to print here. Colors and lines are for a person at a terminal; piped output is plain ASCII.
export const looks = (out = process.stdout, env = process.env) => ({ tty: !!out.isTTY, color: !!out.isTTY && !env.NO_COLOR, width: out.isTTY ? out.columns : undefined });

// Columns a text takes: Korean, Chinese and Japanese letters (in names and paths) two each.
export const columns = (s) => [...s].reduce((n, c) => n + (/[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/.test(c) ? 2 : 1), 0);

export const plural = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

// The report, as text: a tree for each config file, every problem under the server that has it, and the count last.
// results: the DuoM answer for each found server (same order); null when DuoM was not asked or did not answer, {item: null} when
// it does not know the server. all: the command, page and notes of every server as well.
export function report(found, results, { problems = [], home = homedir(), all = false, offline = null, tip = "", version = "", tty = false, color = false, width } = {}) {
  const [dot, branch, end, side] = tty ? ["●", "├── ", "└── ", "│   "] : ["*", "|-- ", "`-- ", "|   "];
  const max = width ? Math.max(40, Math.min(width, 100)) - 1 : Infinity; // piped text is not cut into lines
  const paint = (style, s) => (color && style && s ? `\x1b[${COLOR[style]}m${s}\x1b[0m` : s);
  const lines = [];
  // One paragraph of [text, style] parts. first and rest are the [text, style] parts before its first and its next lines.
  // Breaks at spaces only, so a path, an address or a package name stays in one piece and can be copied.
  const put = (first, rest, ...parts) => {
    let line = [...first];
    let used = columns(first.map(([s]) => s).join(""));
    const flush = () => lines.push(line.map(([s, style], i) => paint(style, i === line.length - 1 ? s.trimEnd() : s)).join(""));
    const indent = columns(rest.map(([s]) => s).join(""));
    let empty = true;
    for (const [text, style] of parts)
      // Names come from config files and answers from a server: a control character in them could redraw the terminal.
      for (const word of String(text).replace(/\p{Cc}/gu, " ").split(/(?<= )(?! )/)) {
        // One too long for any line stays where it is: the terminal wraps it.
        if (!empty && used + columns(word.trimEnd()) > max && columns(word.trimEnd()) <= max - indent) {
          flush();
          line = [...rest];
          used = indent;
        }
        if (line.length && line.at(-1)[1] === style) line[line.length - 1] = [line.at(-1)[0] + word, style];
        else line.push([word, style]);
        used += columns(word);
        empty = false;
      }
    flush();
  };
  const say = (...parts) => put([], [], ...parts);
  const short = (file) => (/^[\\/]/.test(file.slice(home.length)) && file.startsWith(home) ? `~${file.slice(home.length)}` : file);
  const placeOf = (f) => `${short(f.file)}${f.where ? ` for ${f.where}` : ""}`;

  const seen = new Map(); // the same server with the same problem in another file is told in full once
  const rows = found.map((f, i) => {
    const r = results[i];
    const sig = signalsFor(f, r);
    const bad = findings(f, r, sig);
    const has = (id) => sig.find((s) => s.ruleId === id && s.severity === "info");
    const { full, state } = stateOf(f, r, sig, bad.length > 0);
    const key = bad.length ? JSON.stringify([f.name, bad]) : "";
    const same = seen.get(key);
    if (key && !same) seen.set(key, placeOf(f));
    return { f, r, sig, bad, same, full, level: bad[0]?.level ?? (full ? "ok" : "unknown"), words: [state, ...justOut(f, r), ...(has("local.unpinned") ? ["no version set"] : []), ...(has("local.key") ? [`key in plain text (${has("local.key").evidence})`] : [])].join(", "), loose: has("local.unpinned"), recent: has("local.recent"), key: has("local.key") };
  });

  lines.push("");
  say([`DuoM Audit${version ? ` v${version}` : ""}`, "bold"], ["  checks the add-ons (MCP servers) of your AI tools", "dim"]);
  rows.forEach((x, i) => {
    const { f, r, sig, bad, same, level } = x;
    const heading = (y) => y && `${y.f.tool} ${placeOf(y.f)}`;
    const starts = heading(rows[i - 1]) !== heading(x);
    const last = heading(rows[i + 1]) !== heading(x);
    const open = (y) => all || (y.bad.length && !y.same); // a server with lines of its own under it gets room around it
    if (starts) {
      lines.push("");
      put([[`${dot} `]], [["  "]], ["Checking "], [placeOf(f), "bold"], [` found ${plural(rows.filter((y) => heading(y) === heading(x)).length, "MCP server")} in ${f.tool}`, "dim"]);
    }
    if (starts || open(x) || open(rows[i - 1])) lines.push(paint("dim", side.trimEnd()));
    const under = [last ? "    " : side, "dim"];
    const updates = bad.filter((b) => b.level === "update").length;
    const counts = [...(bad.length - updates ? [plural(bad.length - updates, "problem")] : []), ...(updates ? [plural(updates, "update")] : [])].join(", ");
    put([[last ? end : branch, "dim"]], [under, ["  "]], [f.name, level === "unknown" ? "bold" : level], ...(bad.length ? [[` ${counts}`], ...(same ? [[`, the same as in ${same}`, "dim"]] : [])] : [[`  ${x.words}`, "dim"]]));
    const note = (label, text) => put([under, ["  "]], [under, ["  "]], [`${label}: `, "dim"], [text]);
    if (!same)
      for (const b of bad) {
        put([under, [`${dot} `, b.level]], [under, ["  "]], [b.title, b.level], [b.why ? `: ${b.why}` : ""]);
        for (const [label, text] of b.notes) note(label, text);
      }
    if (bad.length && !x.full) note("Coverage", x.words);
    if (!all) return;
    note("Runs", f.id.runs);
    if (r?.item) note("Page", r.item.url);
    if (r?.item?.version && f.id.version && f.id.version !== r.item.version) note("Versions", `DuoM checked ${r.item.version}, you use ${f.id.version}`);
    for (const s of sig.filter((s) => s.ruleId === "local.vuln" || !s.ruleId.startsWith("local."))) note(`Signal (${s.severity})`, `${s.message}${s.evidence && s.evidence !== f.id.runs ? ` (${s.evidence})` : ""}`);
  });
  for (const p of problems) lines.push(""), put([[`${dot} `, "medium"]], [["  "]], [`Could not read ${p}`]);

  const count = (level) => rows.filter((x) => x.level === level).length;
  const parts = [["high", "to fix"], ["medium", "to look at"], ["update", "to update"], ["ok", "with no problems found"], ["unknown", "not fully checked"]].filter(([l]) => count(l));
  lines.push("");
  say([`${plural(found.length, "MCP server")}: `, "bold"], ...parts.flatMap(([l, words], i) => [[`${count(l)} ${words}`, l === "unknown" ? "bold" : l], [i < parts.length - 1 ? ", " : ". "]]), ["Nothing was changed.", "dim"]);
  if (offline) say([`DuoM could not be reached (${offline}), so this check is not complete. Try again in a moment.`, "medium"]);

  if (seen.size) {
    lines.push("");
    if (rows.some(({ f, r }) => versionFix(f, r))) say(["To change versions with known problems, run npx @duom/cli fix", "bold"]);
    else {
      say(["To fix it with your AI tool, paste this into it:", "bold"]);
      say(["Run npx @duom/cli audit and help me fix what it finds. Ask me before each change."]);
    }
  }

  lines.push("");
  const loose = rows.find((x) => x.loose)?.f.id.key;
  const hint = (text) => say([text, "dim"]);
  if (loose) hint(`No version set: a new release can start running without you noticing. Write the version you use after the name, like ${loose.replace(/^\w+:/, "")}${loose.startsWith("npm:") ? "@" : "=="}1.2.3`);
  if (rows.some((x) => x.recent)) hint("Out for less than 7 days: a hacked version is usually found in its first days. Keep it if it fixes a security problem. If not, an older one can be safer until then.");
  if (rows.some((x) => x.key)) hint("Key in plain text: don't share that file, back it up in public or show it on screen.");
  for (const words of new Set(rows.flatMap((x) => (x.f.id.local && x.f.id.installed?.check) || []))) hint(`From January 5, 2027 installed programs are checked too. Until then: npx @duom/cli check ${words}`);
  if (count("unknown")) hint("Not checked: not a sign of danger. Don't remember adding it? Find out what it is, or remove it.");
  if (count("ok")) hint("No problems found: not a promise that it is safe.");
  lines.push("");
  if (tip) say([tip]);
  if (!all) hint("Use npx @duom/cli audit --all to see every detail.");
  hint("Sent to DuoM: package names, versions and server addresses. Never keys, file paths or settings.");
  lines.push("");
  return { text: lines.join("\n"), high: rows.filter((x) => x.sig.some((s) => s.severity === "high")).length };
}

// Finds, asks DuoM once for everything, and returns the report. Sent: lookup keys and pinned versions only.
// ctx: where to look (collect), how to print (report) and onStep.
export async function audit(api, ctx = {}) {
  ctx.onStep?.("Reading the settings of your AI tools");
  const { found, problems } = collect(ctx);
  if (!found.length) return { text: ["", "No MCP servers found on this computer, so there is nothing to check.", "Looked in Claude Code, Claude Desktop, Cursor, VS Code, Windsurf, Antigravity, Gemini CLI, LM Studio, Codex and Grok Build.", ...problems.map((p) => `Could not read ${p}`), ""].join("\n"), high: 0 };
  ctx.onStep?.(`Checking ${plural(found.length, "MCP server")}`);
  const { results, offline } = await lookup(api, found);
  await recommend(api, found, results, behind);
  return report(found, results, { ...ctx, problems, offline });
}

// `duom check`: the same look at an install command before anyone runs it. words: the command as typed, or one quoted text.
export async function check(api, words, { version = "", color = false } = {}) {
  const quoted = (w) => (w.includes('"') ? `'${w}'` : /[\s'&|;<>()$]/.test(w) ? `"${w}"` : w);
  // PowerShell takes the -- out of "claude mcp add name -- npx -y ...", and without it the command fails on -y.
  const [added] = words[1] === "mcp" && words[2] === "add" && !words.includes("--") ? fromCommand(words.map(quoted).join(" ")) : [];
  if (added?.server.args?.some((a) => a.startsWith("-"))) words = words.toSpliced(-added.server.args.length - 1, 0, "--");
  const text = words.length === 1 ? words[0].trim() : words.map(quoted).join(" ");
  const servers = fromCommand(/^(@[\w.-]+\/)?[\w.-]+(@[\w.-]+)?$/.test(text) ? `npx ${text}` : text);
  if (!servers.length) throw new Error(`That could not be read as an install command. Paste the one from the server's page, for example:
  npx @duom/cli check claude mcp add playwright npx @playwright/mcp@latest
  npx @duom/cli check https://mcp.linear.app/mcp
Or paste it at https://duom.cloud/check`);
  const found = servers.map((s) => ({ ...s, tool: "", file: "", where: "", scope: "user", id: identify(s.server) }));
  const { results, offline } = await lookup(api, found);
  const open = found.length === 1 && (results[0]?.item || results[0]?.release) && canPin(found[0], signalsFor(found[0], results[0]));
  await recommend(api, found, results, (f, r) => open || behind(f, r));
  const paint = (style, s) => (color ? `\x1b[${COLOR[style]}m${s}\x1b[0m` : s);
  const clean = (s) => String(s).replace(/\p{Cc}/gu, " ");
  const lines = ["", `${paint("bold", `DuoM Check${version ? ` v${version}` : ""}`)}  ${paint("dim", "looks at an install command before you run it")}`];
  let high = 0;
  found.forEach((f, i) => {
    const r = results[i];
    const sig = signalsFor(f, r);
    const bad = findings(f, r, sig);
    const { full, state } = stateOf(f, r, sig, bad.length > 0);
    if (sig.some((s) => s.severity === "high")) high++;
    lines.push("", `${paint(bad[0]?.level ?? (full ? "ok" : "bold"), clean(f.name))}${bad.length && full ? "" : `  ${clean(state)}`}`, `  ${paint("dim", `Runs: ${clean(f.id.runs)}`)}`);
    for (const b of bad) {
      lines.push(`  ${paint(b.level, b.title)}${b.why ? `: ${clean(b.why)}` : ""}`);
      // The advice of audit is for a server already in use.
      for (const [label, note] of b.notes) lines.push(`    ${paint("dim", `${label}:`)} ${clean(note).replace("before you use it again. If you don't trust who made it, remove it.", "before you install it. If you don't trust who made it, don't.").replace(/^Remove ".*" now\./, "Do not install it.")}`);
    }
    for (const text of justOut(f, r)) lines.push(`  ${paint("dim", "Note:")} ${clean(text)}. DuoM waits at least 7 days before it recommends a version, unless only that one fixes a known problem: a hacked version is usually found in its first days.`);
    if (r?.item) lines.push(`  ${paint("dim", `Page: ${clean(r.item.url)}`)}`);
    if (!open) return;
    const fixed = pinned(text, f.id, f.pin?.version);
    const ids = f.pin?.ids ?? [];
    const named = `${ids.length ? `: ${ids.slice(0, 2).join(", ")}` : ""}${ids.length > 2 ? ` +${ids.length - 2}` : ids.length ? "" : "."}${ids.length && ids.every((id) => f.pin.makerOnly?.includes(id)) ? ` (its maker's own advisory, not on OSV yet${publishedAgo(sinceMaker(ids, f.pin.makerSince))})` : ""}`;
    const why = { wait: `The newest, ${f.pin?.newest}, has no known problem either, but is too recent (${outFor(f.pin?.newestAt)}).`, fix: `It is newer than 7 days because it fixes a known problem${named}`, older: `A later version has a known problem${named}` }[f.pin?.why];
    lines.push("", `This command installs whatever is newest each time it starts. ${fixed ? `DuoM recommends ${f.pin.version} (${outFor(f.pin.at)}):` : f.pin === null ? "No version to recommend was found." : "The version to use instead could not be looked up. Try again in a minute."}`);
    if (fixed) lines.push(`  ${paint("bold", clean(fixed))}`, ...(why ? [paint("dim", clean(why + (Number.isInteger(f.pin.waits) ? ` It can start programs or delete files, so DuoM waits ${f.pin.waits} days.` : "")))] : []));
  });
  lines.push("");
  if (offline) lines.push(paint("medium", `DuoM could not be reached (${offline}), so this check is not complete. Try again in a moment.`));
  lines.push(paint("dim", "Nothing was installed or run. No problems found is not a promise that it is safe."), paint("dim", "Sent to DuoM: the package name, version or server address. Never keys, file paths or settings."), "");
  return { text: lines.join("\n"), high };
}
