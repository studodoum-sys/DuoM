// `duom audit`: finds the MCP servers already set up in this computer's AI tools, works out which package or address each
// one runs, and asks DuoM for their risk signals. Reads config files only; changes nothing. Pure helpers are exported for tests.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { identify, lookup, serversIn, signalsFor } from "./mcp-config.mjs";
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
    { tool: "Gemini CLI", file: join(home, ".gemini", "settings.json"), format: "json", key: "mcpServers", scope: "user" },
    { tool: "Gemini CLI", file: join(cwd, ".gemini", "settings.json"), format: "json", key: "mcpServers", scope: "project" },
    { tool: "LM Studio", file: join(home, ".lmstudio", "mcp.json"), format: "json", key: "mcpServers", scope: "user" },
    { tool: "Codex", file: join(home, ".codex", "config.toml"), format: "toml", scope: "user" },
    { tool: "Codex", file: join(cwd, ".codex", "config.toml"), format: "toml", scope: "project" },
    { tool: "Grok Build", file: join(home, ".grok", "config.toml"), format: "toml", scope: "user" },
  ];
}

// Everything audit found, without asking DuoM: [{tool, file, scope, where, name, server, id}].
export function collect(ctx = {}) {
  const found = [];
  const problems = [];
  const seen = new Set();
  for (const cfg of configFiles(ctx)) {
    // Run from the home folder, a project file and the user file are the same file.
    if (seen.has(cfg.file) || !existsSync(cfg.file)) continue;
    seen.add(cfg.file);
    try {
      for (const s of serversIn(cfg, readFileSync(cfg.file, "utf8"))) if (s.server && typeof s.server === "object") found.push({ ...cfg, ...s, id: identify(s.server) });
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

// A newer version to move to, or null: the one DuoM lists, unless that has a known vulnerability too, then the clean release
// DuoM found after it. The version DuoM lists can itself be behind npm or PyPI, so it is never called the newest.
function betterVersion(f, item) {
  if (!item || !/^(npm|pypi):/.test(f.id.key ?? "")) return null;
  const has = (rule) => item.signals.find((s) => s.ruleId === rule);
  const to = has("code.known-vuln") ? has("code.newer-release")?.evidence?.split("@").pop() : item.version;
  return compareVersions(f.id.version, to) === -1 ? to : null;
}

// What to do about one server: {rank, problem, fix: [lines]}, or null when there is nothing to do now.
function todo(f, r, sig) {
  const s = sig.find((x) => x.severity === "high" || x.severity === "medium") ?? (r?.vulns?.length ? sig.find((x) => x.severity === "low") : undefined);
  const to = betterVersion(f, r?.item);
  const pkg = f.id.key?.replace(/^\w+:/, "");
  // As written in the file ("Zotero_MCP==0.18.1"), so it can be found with a search.
  const from = to && ((f.server.args ?? []).map(String).find((a) => a.endsWith(`@${f.id.version}`) || a.endsWith(`==${f.id.version}`)) ?? f.id.version);
  const change = to && `change ${from} to ${from.slice(0, -f.id.version.length)}${to}`;
  if (!s) return change ? { rank: 3, level: "update", problem: `You run ${f.id.version}. DuoM lists ${to}.`, fix: [change] } : null;
  const more = sig.filter((x) => x !== s && x.severity !== "info").length;
  const fix = [];
  if (r?.vulns?.length && s.message.startsWith("The version you run")) {
    const id = r.vulns[0];
    if (r.vulns.some((v) => v.startsWith("MAL-"))) fix.push(`remove "${f.name}": this version is reported as malware`);
    else fix.push(change || (f.id.key.startsWith("npm:") ? `see the newest version with: npm view ${pkg} version` : `see the newest version on https://pypi.org/project/${pkg}/`));
    fix.push(`what it is: https://osv.dev/vulnerability/${id}`);
  } else if (s.message.startsWith("mcp-remote,")) fix.push("change mcp-remote to a newer version, see it with: npm view mcp-remote version");
  else if (s.message.startsWith("A key is written")) fix.push(`move ${s.evidence} to an environment variable; if this file was ever shared, make a new key`);
  else fix.push(`read why before you keep using it: ${r?.item?.url ?? ""}`);
  return { rank: { high: 0, medium: 1, low: 2 }[s.severity], level: s.severity, problem: `${s.message}${s.evidence ? ` (${s.evidence})` : ""}${more ? `, and ${more} more` : ""}`, fix };
}

// The report, as lines of text: what to fix and how first, then the other servers. results: the DuoM answer for each found server
// (same order); null when DuoM was not asked or did not answer, {item: null} when it answered that it does not know the server.
// all: every server with its command, page and notes; otherwise one line per outcome.
export function report(found, results, problems = [], home = homedir(), all = true) {
  const lines = [];
  const files = [...new Set(found.map((f) => f.file))];
  const short = (file) => (/^[\\/]/.test(file.slice(home.length)) && file.startsWith(home) ? `~${file.slice(home.length)}` : file);
  const placeOf = (f) => `${f.tool}  ${short(f.file)}${f.where ? `  (project ${f.where})` : ""}`;
  const counts = { high: 0, other: 0, unknown: 0, unchecked: 0, clean: 0 };
  const todos = new Map(); // the same server with the same problem in several tools is one thing to do
  const detail = [];
  const groups = { "nothing found": new Set(), "minor signals": new Set(), "not in DuoM": new Set(), "not checked": new Set() };
  found.forEach((f, i) => {
    if (i === 0 || placeOf(found[i - 1]) !== placeOf(f)) detail.push("", placeOf(f));
    const r = results[i];
    const sig = signalsFor(f, r);
    const t = todo(f, r, sig);
    if (t) {
      const k = JSON.stringify([f.name, t]);
      if (!todos.has(k)) todos.set(k, { ...t, name: f.name, places: new Set() });
      todos.get(k).places.add(placeOf(f));
    }
    detail.push(`  ${f.name}  ${f.id.runs}`);
    if (r?.item) detail.push(`    ${r.item.title}  ${r.item.url}${f.id.version && f.id.version !== r.item.version ? `  (DuoM checked ${r.item.version}, you run ${f.id.version})` : ""}`);
    else if (f.id.key && r) detail.push("    Not found in DuoM's catalog (servers on the official MCP registry).");
    else if (f.id.key) detail.push("    Not looked up in DuoM (it could not be reached): local checks only.");
    // Only OSV knew this one, and only for a pinned npm or PyPI version.
    const onlyVulns = r && !r.item && r.vulns && f.id.version && !r.vulns.length ? `no known vulnerabilities in ${f.id.version}` : "";
    // The line above already shows what it runs.
    for (const s of sig.slice(0, 6)) detail.push(`    [${s.severity}] ${s.message}${s.evidence && s.evidence !== f.id.runs ? ` (${s.evidence})` : ""}`);
    if (sig.length > 6) detail.push(`    ... ${sig.length - 6} more${r?.item ? ` on ${r.item.url}` : ""}`);
    if (onlyVulns) detail.push(`    N${onlyVulns.slice(1)}. Nothing else was checked.`);
    else if (!sig.length && r?.item) detail.push("    No risk signals found (not a safety guarantee).");
    if (!t) groups[!r ? "not checked" : !r.item ? "not in DuoM" : sig.some((s) => s.severity !== "info") ? "minor signals" : "nothing found"].add(onlyVulns ? `${f.name} (${onlyVulns})` : f.name);
    if (sig.some((s) => s.severity === "high")) counts.high++;
    else if (sig.some((s) => s.severity !== "info")) counts.other++;
    else if (f.id.key && r && !r.item) counts.unknown++;
    else if (!r) counts.unchecked++; // nothing to look up (a local program, a private address) or DuoM did not answer
    else counts.clean++;
  });
  lines.push(
    `DuoM audit: ${found.length} MCP server${found.length === 1 ? "" : "s"} in ${files.length} config file${files.length === 1 ? "" : "s"}. Nothing was changed.`,
    ...(all ? [`Summary: ${counts.high} with high risk signals, ${counts.other} with other signals, ${counts.unknown} not in DuoM's catalog, ${counts.clean} with nothing found${counts.unchecked ? `, ${counts.unchecked} that could not be looked up` : ""}.`] : []),
    "",
  );
  // Not a risk in itself, so it never counts as something to fix: one line for all servers it is true of.
  const named = (start) => found.flatMap((f, i) => signalsFor(f, results[i]).filter((s) => s.severity === "info" && s.message.startsWith(start)).map((s) => ({ f, s })));
  const names = (rows, text) => [...new Set(rows.map(text))].join(", ");
  const loose = named("No version pinned");
  const keys = named("A key is written");
  const tips = [];
  if (loose.length) {
    const { id } = loose[0].f;
    tips.push(`No version pinned: ${names(loose, ({ f }) => f.name)}`, `  Write the version you use now, like ${id.key.replace(/^\w+:/, "")}${id.key.startsWith("npm:") ? "@" : "=="}1.2.3, so a new release can't change what runs.`);
  }
  if (keys.length) tips.push(`Key in plain text: ${names(keys, ({ f, s }) => `${f.name} (${s.evidence}) in ${short(f.file)}`)}`, "  Move it to an environment variable, or keep this file out of git, backups and screenshots.");
  const list = [...todos.values()].sort((a, b) => a.rank - b.rank);
  if (!list.length) lines.push("Nothing to fix from what could be checked (not a safety guarantee).");
  else lines.push("DO THIS");
  list.forEach((t, i) => {
    lines.push(...(i ? [""] : []), `${i + 1}. [${t.level}] ${t.name}: ${t.problem}`);
    t.fix.forEach((x, j) => lines.push(`   ${j ? "    " : "Fix:"} ${x}`));
    for (const p of t.places) lines.push(`   In:  ${p}`);
  });
  if (list.length) lines.push("", "After a change, restart the tool and run this command again.");
  if (tips.length) lines.push("", "ALSO GOOD TO DO", ...tips);
  const rest = Object.entries(groups).filter(([, names]) => names.size);
  if (all) lines.push("", "ALL SERVERS", ...detail.slice(1));
  else {
    if (rest.length) lines.push("", list.length ? "OTHER SERVERS" : "YOUR SERVERS", ...rest.map(([label, names]) => `${label.padEnd(15)}${[...names].join(", ")}`));
    lines.push("", "Every server with its details: add --all to the command.");
  }
  for (const p of problems) lines.push("", `Skipped ${p}`);
  return { text: lines.join("\n"), high: counts.high };
}

// Colors for a terminal: only the severity, the headings and the fix, so the eye lands on what to do.
export function paint(text) {
  const c = (n, s) => `\x1b[${n}m${s}\x1b[0m`;
  return text
    .replace(/\[high\]/g, c("1;31", "[high]"))
    .replace(/\[medium\]/g, c("1;33", "[medium]"))
    .replace(/\[(low|update)\]/g, (m) => c("1;36", m))
    .replace(/\[info\].*/g, (m) => c("2", m))
    .replace(/^(DO THIS|ALSO GOOD TO DO|(?:ALL|OTHER|YOUR) SERVERS)$/gm, (m) => c("1", m))
    .replace(/^( {3}Fix: )(.*)$/gm, (m, a, b) => a + c("32", b));
}

// Finds, asks DuoM once for everything, and returns the report. Sent: lookup keys and pinned versions only.
export async function audit(api, ctx = {}) {
  ctx.onStep?.("Reading the configs of your AI tools");
  const { found, problems } = collect(ctx);
  if (!found.length) return { text: ["No MCP servers found in the usual config files of Claude Code, Claude Desktop, Cursor, VS Code, Windsurf, Gemini CLI, LM Studio, Codex or Grok Build.", ...problems.map((p) => `Skipped ${p}`)].join("\n"), high: 0 };
  ctx.onStep?.(`Checking ${found.length} MCP server${found.length === 1 ? "" : "s"}: ${[...new Set(found.map((f) => f.tool))].join(", ")}`);
  const { results, offline } = await lookup(api, found);
  const out = report(found, results, problems, ctx.home, !!ctx.all);
  if (offline) out.text += `\n\nCould not reach DuoM (${offline}), so only the local checks ran.`;
  out.text += "\n\nSent to DuoM to look these up: package names, pinned versions and server addresses (no keys, paths or settings).";
  return out;
}
