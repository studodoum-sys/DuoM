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
    { tool: "Claude Code", file: join(home, ".claude.json"), format: "claude", key: "mcpServers", scope: "user" },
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

// The report, as lines of text. results: the DuoM answer for each found server (same order); null when DuoM was not asked
// or did not answer, {item: null} when it answered that it does not know the server.
export function report(found, results, problems = []) {
  const lines = [];
  const files = [...new Set(found.map((f) => f.file))];
  lines.push(`DuoM audit: ${found.length} MCP server${found.length === 1 ? "" : "s"} in ${files.length} config file${files.length === 1 ? "" : "s"}. Nothing was changed.`, "");
  const headOf = (f) => `${f.tool}  ${f.file}${f.where ? `  (project ${f.where})` : ""}`;
  const counts = { high: [], other: 0, unknown: 0, unchecked: 0, clean: 0 };
  found.forEach((f, i) => {
    if (i === 0 || headOf(found[i - 1]) !== headOf(f)) lines.push(...(i ? [""] : []), headOf(f));
    const r = results[i];
    const sig = signalsFor(f, r);
    lines.push(`  ${f.name}  ${f.id.runs}`);
    if (r?.item) lines.push(`    ${r.item.title}  ${r.item.url}${f.id.version && f.id.version !== r.item.version ? `  (DuoM checked ${r.item.version}, you run ${f.id.version})` : ""}`);
    else if (f.id.key && r) lines.push(`    Not found in DuoM's catalog (it lists the servers on the official MCP registry), so nothing is known about it here.`);
    else if (f.id.key) lines.push("    Not looked up in DuoM (it could not be reached): local checks only.");
    for (const s of sig.slice(0, 6)) lines.push(`    [${s.severity}] ${s.message}${s.evidence ? ` (${s.evidence})` : ""}`);
    if (sig.length > 6) lines.push(`    ... ${sig.length - 6} more${r?.item ? ` on ${r.item.url}` : ""}`);
    if (!sig.length && (r || !f.id.key)) lines.push("    No risk signals found (not a safety guarantee).");
    if (sig.some((s) => s.severity === "high")) counts.high.push(`${f.name} (${f.tool})`);
    else if (sig.some((s) => s.severity !== "info")) counts.other++;
    else if (f.id.key && r && !r.item) counts.unknown++;
    else if (!r) counts.unchecked++; // nothing to look up (a local program, a private address) or DuoM did not answer
    else counts.clean++;
  });
  for (const p of problems) lines.push("", `Skipped ${p}`);
  lines.push(
    "",
    `Summary: ${counts.high.length} with high risk signals, ${counts.other} with other signals, ${counts.unknown} not in DuoM's catalog, ${counts.clean} with nothing found${counts.unchecked ? `, ${counts.unchecked} that could not be looked up` : ""}.`,
  );
  if (counts.high.length) lines.push(`Look at these first: ${counts.high.join(", ")}.`);
  return { text: lines.join("\n"), high: counts.high.length };
}

// Finds, asks DuoM once for everything, and returns the report. Sent: lookup keys and pinned versions only.
export async function audit(api, ctx = {}) {
  const { found, problems } = collect(ctx);
  if (!found.length) return { text: ["No MCP servers found in the usual config files of Claude Code, Claude Desktop, Cursor, VS Code, Windsurf, Gemini CLI, LM Studio, Codex or Grok Build.", ...problems.map((p) => `Skipped ${p}`)].join("\n"), high: 0 };
  const { results, offline } = await lookup(api, found);
  const out = report(found, results, problems);
  if (offline) out.text += `\n\nCould not reach DuoM (${offline}), so only the local checks ran.`;
  out.text += "\nSent to DuoM to look these up: package names, pinned versions and server addresses (no keys, paths or settings).";
  return out;
}
