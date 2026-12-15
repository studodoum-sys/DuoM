// `duom audit`: finds the MCP servers already set up in this computer's AI tools, works out which package or address each
// one runs, and asks DuoM for their risk signals. Reads config files only; changes nothing. Pure helpers are exported for tests.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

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

// JSON with comments and trailing commas (VS Code's mcp.json allows both). Strings are left alone.
export function stripJsonc(text) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      const start = i;
      for (i++; i < text.length && text[i] !== '"'; i++) if (text[i] === "\\") i++;
      out += text.slice(start, i + 1);
    } else if (c === "/" && text[i + 1] === "/") while (i < text.length && text[i] !== "\n") i++;
    else if (c === "/" && text[i + 1] === "*") {
      i = text.indexOf("*/", i + 2);
      if (i < 0) break;
      i++;
    } else out += c;
  }
  return out.replace(/,(\s*[}\]])/g, "$1");
}

// Only what audit needs from TOML: [mcp_servers.<name>] and [mcp_servers.<name>.<table>] with strings, string arrays
// (also over several lines) and inline tables of strings.
export function parseTomlServers(text) {
  const servers = {};
  let cur = null;
  const lines = text.split(/\r?\n/);
  const str = (v) => (v.startsWith("'") ? v.slice(1, -1) : JSON.parse(v));
  const value = (v) => {
    v = v.trim();
    if (v.startsWith("[")) return [...v.matchAll(/"(?:[^"\\]|\\.)*"|'[^']*'/g)].map((m) => str(m[0]));
    if (v.startsWith("{")) return Object.fromEntries([...v.matchAll(/([\w-]+|"[^"]*")\s*=\s*("(?:[^"\\]|\\.)*"|'[^']*')/g)].map((m) => [m[1].replace(/"/g, ""), str(m[2])]));
    return /^("|')/.test(v) ? str(v.replace(/\s+#.*$/, "")) : v;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const head = line.match(/^\[mcp_servers\.("[^"]+"|[\w-]+)(?:\.([\w-]+))?\]$/);
    if (head) {
      const name = head[1].replace(/"/g, "");
      servers[name] ??= {};
      cur = head[2] ? (servers[name][head[2]] ??= {}) : servers[name];
      continue;
    }
    if (line.startsWith("[")) cur = null;
    const kv = cur && line.match(/^([\w-]+)\s*=\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2];
    while (v.trim().startsWith("[") && (v.match(/\[/g) ?? []).length > (v.match(/\]/g) ?? []).length && i + 1 < lines.length) v += " " + lines[++i].trim();
    try {
      cur[kv[1]] = value(v);
    } catch {
      // A value this reader does not understand is skipped, not guessed.
    }
  }
  return servers;
}

// Every server in one config file, as [{name, where, server}]. Claude Code also keeps servers per project in ~/.claude.json.
export function serversIn(cfg, text) {
  if (cfg.format === "toml") return Object.entries(parseTomlServers(text)).map(([name, server]) => ({ name, where: "", server }));
  const doc = JSON.parse(stripJsonc(text));
  const list = (obj, where) => Object.entries(obj && typeof obj === "object" ? obj : {}).map(([name, server]) => ({ name, where, server }));
  const out = list(doc?.[cfg.key], "");
  if (cfg.format === "claude") for (const [dir, p] of Object.entries(doc?.projects ?? {})) out.push(...list(p?.mcpServers, dir));
  return out;
}

const base = (cmd) => String(cmd ?? "").split(/[\\/]/).pop().toLowerCase().replace(/\.(cmd|exe|bat|ps1)$/, "");
const npmSpec = (s) => {
  const m = s.match(/^(@[^/@\s]+\/[^@\s]+|[^@\s]+)(?:@(.+))?$/);
  return m && { name: m[1].toLowerCase(), version: m[2] };
};
const pySpec = (s) => {
  if (/^(git\+|https?:|\.|\/)/.test(s)) return null;
  const m = s.match(/^([A-Za-z0-9][\w.-]*)(?:\[[^\]]*\])?(?:(?:==|@)([\w.+-]+))?/);
  return m && { name: m[1].toLowerCase().replace(/_/g, "-"), version: m[2] };
};
const VALUE_FLAGS = new Set("-e --env -v --volume --name --network --net -p --publish --env-file -w --workdir -u --user --mount --entrypoint --platform -l --label -m --memory --cpus --add-host --pull --hostname -h --dns --restart --cap-add --cap-drop --device --tmpfs --ulimit --shm-size --gpus --runtime --security-opt --ipc --pid --log-driver --stop-signal".split(" "));
// A path part that looks like a personal token or id (Zapier, Arcade gateways ...): such an address is never sent, and shown as ***.
const TOKENISH = /^((sk|pk|gw|key|tok)[-_]|[A-Za-z0-9_-]{24,}$)|(?=.*\d)(?=.*[a-z])[A-Za-z0-9_-]{16,}$/;
const hidePath = (u) => u.replace(/[?#].*$/, "").replace(/(https?:\/\/[^/]+)(\/.*)?$/i, (m, host, path = "") => host + path.split("/").map((p) => (TOKENISH.test(p) ? "***" : p)).join("/"));
export const urlKey = (u) => "url:" + u.toLowerCase().replace(/^https?:\/\//, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
export const ociKey = (img) => "oci:" + img.toLowerCase().replace(/@sha256:.*$/, "").replace(/:[^/:]*$/, "").replace(/^(index\.)?docker\.io\//, "").replace(/^library\//, "");

const remote = (url) => (hidePath(url) !== url.replace(/[?#].*$/, "") ? { runs: hidePath(url), privateUrl: true } : { key: urlKey(url), runs: hidePath(url) });

// What a server entry runs: {key, version, runs} for something DuoM can look up, or {runs, local: true} for code on this disk.
export function identify(server) {
  const runs = server.url ?? server.serverUrl ?? server.httpUrl ?? shown([server.command, ...(server.args ?? [])].filter(Boolean).map(String));
  const url = server.url ?? server.serverUrl ?? server.httpUrl;
  if (url) return remote(url);
  let cmd = base(server.command);
  let args = (server.args ?? []).map(String);
  if (cmd === "cmd" && /^\/c$/i.test(args[0] ?? "")) [cmd, args] = [base(args[1]), args.slice(2)];
  if ((cmd === "pnpm" || cmd === "yarn") && args[0] === "dlx") [cmd, args] = ["npx", args.slice(1)];
  if (cmd === "npm" && args[0] === "exec") [cmd, args] = ["npx", args.slice(1)];
  if (cmd === "uv" && args[0] === "tool" && args[1] === "run") [cmd, args] = ["uvx", args.slice(2)];
  if (cmd === "pipx" && args[0] === "run") [cmd, args] = ["uvx", args.slice(1)];

  if (cmd === "npx" || cmd === "bunx" || cmd === "pnpx") {
    const p = args.findIndex((a) => a === "-p" || a === "--package");
    const spec = p >= 0 ? args[p + 1] : (args.find((a) => a.startsWith("--package="))?.slice(10) ?? args.find((a) => !a.startsWith("-")));
    const s = spec && npmSpec(spec);
    if (!s) return { runs, local: true };
    // mcp-remote only connects to a remote server: the address is what matters.
    const target = s.name === "mcp-remote" && args.find((a) => /^https?:\/\//.test(a));
    // mcp-remote's own version matters too (0.1.15 and older let a hostile server run commands, CVE-2025-6514).
    const via = { key: "npm:mcp-remote", version: s.version && s.version !== "latest" ? s.version : undefined };
    if (target) return { ...remote(target), via, runs: shown([server.command, ...args].map(String)).replace(target.replace(/[?#].*$/, ""), hidePath(target)) };
    return { key: `npm:${s.name}`, version: s.version && s.version !== "latest" ? s.version : undefined, runs };
  }
  if (cmd === "uvx") {
    const f = args.findIndex((a) => a === "--from");
    const spec = f >= 0 ? args[f + 1] : args.find((a, i) => !a.startsWith("-") && !["--with", "--python", "-p", "--index", "--index-url"].includes(args[i - 1]));
    const s = spec && pySpec(spec);
    return s ? { key: `pypi:${s.name}`, version: s.version, runs } : { runs, local: true };
  }
  if (cmd === "docker" || cmd === "podman") {
    const rest = args[0] === "container" ? args.slice(1) : args;
    if (rest[0] !== "run") return { runs, local: true };
    for (let i = 1; i < rest.length; i++) {
      const a = rest[i];
      if (VALUE_FLAGS.has(a)) i++;
      else if (!a.startsWith("-")) {
        const tag = a.replace(/@sha256:.*$/, "").match(/:([^/:]+)$/)?.[1];
        return { key: ociKey(a), version: tag && tag !== "latest" ? tag : a.includes("@sha256:") ? "digest" : undefined, runs };
      }
    }
  }
  return { runs, local: true };
}

const SECRET_NAME = /key|token|secret|password|passwd|credential|auth|bearer/i;

// The command line as printed: the value after a key-like flag (--api-key X, --token=X) and URL queries become ***.
export function shown(argv) {
  return argv
    .map((a, i) => (i > 0 && /^--?[\w-]+$/.test(argv[i - 1]) && SECRET_NAME.test(argv[i - 1]) ? "***" : a.replace(/^(--?[\w-]+=)(.+)$/, (m, k, v) => (SECRET_NAME.test(k) ? `${k}***` : m)).replace(/(https?:\/\/[^\s?#]+)[?#]\S*/g, "$1?***")))
    .join(" ");
}
const PLACEHOLDER = /^(\$\{.*\}|\$\w+|<.*>|\{\{.*\}\}|your[\w-]*|x{3,}.*|\*+|changeme|\s*)$/i;

// Checks made here without asking DuoM. Never prints a value, only the name it was found under.
export function localSignals(server, id, scope) {
  const out = [];
  const literal = Object.entries({ ...(server.env ?? {}), ...(server.headers ?? {}) })
    .filter(([k, v]) => SECRET_NAME.test(k) && typeof v === "string" && v.length >= 8 && !PLACEHOLDER.test(v.replace(/^Bearer\s+/i, "")))
    .map(([k]) => k);
  const url = server.url ?? server.serverUrl ?? server.httpUrl;
  if (url && /[?&][^=]*(key|token|secret|auth)[^=]*=[^&]{8,}/i.test(url)) literal.push("a key in the address");
  // A project file usually goes into git with the code, so a key in it is likely to be shared.
  if (literal.length)
    out.push({ severity: scope === "project" ? "medium" : "info", message: `A key is written in plain text in this ${scope === "project" ? "project file (often committed to git)" : "file"}`, evidence: literal.join(", ") });
  if (id.key && /^(npm|pypi):/.test(id.key) && !id.version) out.push({ severity: "info", message: "No version pinned: it runs whatever release is newest each time it starts", evidence: id.runs });
  if (id.privateUrl) out.push({ severity: "info", message: "The address looks like it holds a personal token, so it was not sent to DuoM or shown in full", evidence: id.runs });
  if (id.local) out.push({ severity: "info", message: "Runs a program or script from this computer, which DuoM cannot look up", evidence: id.runs });
  return out;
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

const RANK = { high: 3, medium: 2, low: 1, info: 0 };
const VERSION_RULES = new Set(["code.known-vuln", "code.newer-release"]);

// The signals for one server: DuoM's for the catalog entry, OSV's for the exact version run here, and the local checks.
export function signalsFor(f, r) {
  // The version run here was checked itself, and a version pinned here makes the registry's "not pinned" moot.
  const fromDuom = (r?.item?.signals ?? []).filter((s) => !(r.vulns && VERSION_RULES.has(s.ruleId)) && !(f.id.version && s.ruleId === "mcp.unpinned"));
  const vuln = r?.vulns?.length ? [{ severity: "high", message: "The version you run has known security vulnerabilities", evidence: `${r.version}: ${r.vulns.slice(0, 5).join(", ")}${r.vulns.length > 5 ? ` +${r.vulns.length - 5}` : ""}` }] : [];
  const v = f.viaAnswer;
  if (v?.vulns?.length) vuln.push({ severity: "high", message: "mcp-remote, which connects to this server, has known security vulnerabilities in the version you run", evidence: `mcp-remote@${v.version}: ${v.vulns.slice(0, 5).join(", ")}` });
  return [...vuln, ...fromDuom, ...localSignals(f.server, f.id, f.scope)].sort((a, b) => RANK[b.severity] - RANK[a.severity]);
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
    else if (f.id.key && !r) counts.unchecked++;
    else counts.clean++;
  });
  for (const p of problems) lines.push("", `Skipped ${p}`);
  lines.push(
    "",
    `Summary: ${counts.high.length} with high risk signals, ${counts.other} with other signals, ${counts.unknown} not in DuoM's catalog, ${counts.clean} with nothing found${counts.unchecked ? `, ${counts.unchecked} not looked up` : ""}.`,
  );
  if (counts.high.length) lines.push(`Look at these first: ${counts.high.join(", ")}.`);
  return { text: lines.join("\n"), high: counts.high.length };
}

// Asks DuoM about every server found: {results (same order, null when it did not answer), offline (why)}.
export async function lookup(api, found) {
  // One question per server, plus one for the mcp-remote version a remote server is reached through.
  const queries = found.flatMap((f) => [...(f.id.key ? [{ f, q: { key: f.id.key, version: f.id.version } }] : []), ...(f.id.via?.version ? [{ f, via: true, q: f.id.via }] : [])]);
  let answers = [];
  let offline = null;
  try {
    for (let i = 0; i < queries.length; i += 50) answers.push(...(await api("/api/v1/audit", { servers: queries.slice(i, i + 50).map((x) => x.q) })).results);
  } catch (e) {
    answers = [];
    offline = e.message;
  }
  const byFound = new Map();
  queries.forEach((x, i) => (x.via ? (x.f.viaAnswer = answers[i] ?? null) : byFound.set(x.f, answers[i] ?? null)));
  return { results: found.map((f) => byFound.get(f) ?? null), offline };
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
