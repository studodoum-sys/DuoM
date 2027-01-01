// Why a server does not connect: reads a pasted error message, config or `claude mcp list` output in the browser, names what is
// wrong and writes it right where that is possible. Nothing here is sent anywhere.
// Each rule marked sure was tried with Claude Code 2.1.358 on Windows on 2026-12-29 (docker's from its documentation).
import { ociKey, stripJsonc } from "../../../packages/cli/src/mcp-config.mjs";
import { base, identify, pinRows, readPasted, type Checked } from "./check-config.ts";
import type { System } from "./system.ts";

export type ErrorId = "closed" | "program" | "noPackage" | "noVersion" | "login" | "address" | "json" | "timeout" | "refused" | "half" | "file" | "node" | "stdout" | "policy" | "dash";
export type CauseId =
  | "comma" | "slash" | "quotes" | "shape" | "argsText" | "wrapper" | "vscode" // the file
  | "blank" | "empty" | "oneWord" | "oneArg" | "urlCommand" | "type" | "sse" | "home" | "dockerTty" | "dockerInput" | "winNpx" // one server
  | "noPackage" | "noVersion" | "address"; // by DuoM's answer
export type Problem = { id: ErrorId; v?: string };
// sure: it does stop the server. Otherwise it is worth a look, and shown only to someone whose server does not connect.
// fixed: the new text has it right. v never holds a key: an env variable is given by its name.
export type Cause = { id: CauseId; server?: string; v?: string; sure: boolean; fixed: boolean };
type Servers = ReturnType<typeof readPasted>;
type Server = Servers[number]["server"];
// config: the text the servers were read from, with the file's own mistakes put right. json: it is JSON. states: from a list
// that says how each server is doing; null is a working one.
export type Reading = { problem: Problem | null; config: string | null; json: boolean; servers: Servers; causes: Cause[]; states?: Record<string, Problem | null> };

// The exact reasons before the general ones: npm's own message is often printed right above "Connection closed".
const PKG = String.raw`(@[\w.~-]+\/[\w.~-]+|[\w~-][\w.~-]*)`;
// The second pattern finds the name, which can stand lines after the code.
const ERRORS: [ErrorId, RegExp, RegExp?][] = [
  ["policy", /running scripts is disabled|PSSecurityException|이 시스템에서 스크립트를 실행할 수 없/i],
  ["dash", /unknown option ['"‘’]?-y\b/i],
  ["noVersion", /\bETARGET\b|No matching version found|there is no version of/i, new RegExp(`(?:found for|no version of) ${PKG}(?:@|==)([^\\s'"]+?)\\.?(?=\\s|$)`, "i")],
  ["noPackage", /\bE404\b|is not in this registry|not found in the package registry/i, new RegExp(`['"]${PKG}(?:@[^'"]*)?['"] is not in this|(?:Because |requirement:? \`?)${PKG}[^\n]* not found in the package`, "i")],
  ["program", /spawn (.+?) ENOENT|command not found: (\S+)|([\w.-]+): command not found(?!: )|['"‘]?([\w.-]+)['"’]? is not recognized as|'([\w.-]+)'[^\n]*(?:내부 또는 외부 명령)/i],
  ["refused", /ECONNREFUSED|connection refused/i],
  // An old Node.js stops at ?. ?? and ??= in the code, and takes Node's own fs for a package.
  ["node", /EBADENGINE|Unsupported engine|ERR_REQUIRE_ESM|does not provide an export named|(?:fetch|File|ReadableStream) is not defined|SyntaxError: Unexpected token '[.?]\??=?'(?!,)|Cannot find package 'fs' imported/],
  ["half", /Cannot find (?:module|package) [\s\S]*[\\/]_npx[\\/]/],
  ["file", /Cannot find module ['"]([^'"]+)['"]|can't open file ['"]([^'"]+)['"]|No module named ['"]?([\w.]+)|MODULE_NOT_FOUND|no such file or directory/i],
  ["login", /\b40[13]\b|unauthori[sz]ed|forbidden|needs authentication|invalid_token/i],
  ["stdout", /Unexpected token .+, ?"[^\n]*"[.…]* is not valid JSON/],
  ["json", /not a valid JSON|in JSON at position|could not load app settings|JSON parse error|Missing "mcpServers"/i],
  ["address", /\b40[45]\b|endpoint not found|non-200 status/i],
  ["timeout", /-32001|timed? ?out|ETIMEDOUT/i],
  ["closed", /-32000|connection[ _]closed|server disconnected|transport closed|failed to connect|could not (?:attach|connect) to MCP server/i],
];
export function readError(text: string): Problem | null {
  for (const [id, is, name] of ERRORS) {
    const m = is.exec(text);
    if (!m) continue;
    const found = (name ? (name.exec(text) ?? []) : m).slice(1).filter(Boolean);
    const v = id === "program" ? base(found[0]) : id === "noVersion" ? found.join("@") : found[0];
    return { id, ...(v && { v }) };
  }
  return null;
}

// One line per server: "name: npx -y x - ✘ Failed to connect — why". The command is printed without its quotes.
function fromList(text: string): Reading | null {
  const servers: Servers = [];
  const states: Record<string, Problem | null> = {};
  for (const line of text.split(/\r?\n/)) {
    const [, name, runs, mark, why] = /^\s*(.+?): (\S.*?) - ([✔✓✘✗×!⚠])\s*(.*)$/u.exec(line) ?? [];
    if (!name) continue;
    const [, url, kind] = /^(https?:\S+)(?: \((HTTP|SSE)\))?$/.exec(runs) ?? [];
    const [command, ...args] = runs.split(" ");
    servers.push({ name, server: url ? { type: kind === "SSE" ? "sse" : "http", url } : { command, args } });
    states[name] = /[✔✓]/u.test(mark) ? null : (readError(why) ?? { id: "closed" });
  }
  return servers.length ? { problem: null, config: null, json: false, servers, causes: [], states } : null;
}

type Doc = Record<string, unknown>;
const isDoc = (x: unknown): x is Doc => !!x && typeof x === "object" && !Array.isArray(x);
const parse = (text: string): Doc | null => {
  for (const t of [text, `{${text}}`]) {
    try {
      const doc: unknown = JSON.parse(t);
      if (isDoc(doc)) return doc;
    } catch {}
  }
  return null;
};
const runs = (s: unknown): s is Doc => isDoc(s) && ["command", "url", "serverUrl", "httpUrl"].some((k) => k in s);
// Every place of a config that holds servers by name.
const listsOf = (doc: Doc): Doc[] => {
  const projects = isDoc(doc.projects) ? Object.values(doc.projects).flatMap((p) => (isDoc(p) && isDoc(p.mcpServers) ? [p.mcpServers] : [])) : [];
  const named = [doc.mcpServers, doc.servers].filter(isDoc);
  return named.length || projects.length ? [...named, ...projects] : [doc];
};

// Brackets and strings: what is still open at the end, where the first object ends, and closers with nothing to close.
function brackets(text: string) {
  const open: string[] = [];
  let end = -1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') for (i++; i < text.length && text[i] !== '"' && text[i] !== "\n"; i++) if (text[i] === "\\") i++;
    if (c === "{" || c === "[") open.push(c === "{" ? "}" : "]");
    else if ((c === "}" || c === "]") && open.pop() && !open.length && end < 0) end = i + 1;
  }
  return { missing: open.reverse().join(""), end };
}
// A config whose commas or brackets are off: a comma forgotten at the end of a line, closers missing or too many, or a second
// { "mcpServers": ... } pasted under the first. null: none of these, or not enough to read it.
function reshaped(text: string): Doc | null {
  const t = stripJsonc(text).trim();
  const commas = t.replace(/(["}\]\d]|true|false|null)(\s*\n\s*)(?=["{])/g, "$1,$2");
  for (const x of [commas, t]) {
    const doc = parse(x + brackets(x).missing);
    if (doc) return doc;
  }
  const { end } = brackets(t);
  const [first, second] = [parse(t.slice(0, end)), parse(t.slice(end).replace(/^[\s,}\]]+(?=\{)/, "").trim())];
  if (!first || end <= 0) return null;
  if (!t.slice(end).replace(/[\s,}\]]/g, "")) return first;
  return second && isDoc(first.mcpServers) && isDoc(second.mcpServers) ? { ...first, ...second, mcpServers: { ...first.mcpServers, ...second.mcpServers } } : null;
}

// The file's own mistakes. An answer for any text that looks like a config; doc is null for TOML.
function readFile(source: string): { text: string; doc: Doc | null; causes: Cause[] } | null {
  const causes: Cause[] = [];
  const add = (id: CauseId, more: Partial<Cause> = {}) => causes.push({ id, sure: true, fixed: true, ...more });
  let text = source.trim();
  const straight = text.replace(/[“”„‟]/g, '"');
  if (!/^(?:\{|"[^"\n]+"\s*:|\[mcp_servers\.|\/[/*])/.test(straight)) return null;
  if (straight !== text) add("quotes");
  // A Windows path has no quotes in it, so it ends at the next one, also when a lone backslash stands before that.
  text = straight.replace(/"([A-Za-z]:\\[^"\n]*)"/g, (all, path: string) => {
    const right = path.replace(/\\+/g, (run) => (run.length === 1 ? "\\\\" : run));
    if (right !== path && !causes.some((c) => c.id === "slash")) add("slash", { v: path });
    return `"${right}"`;
  });
  if (/^\s*\[mcp_servers\./m.test(text)) return { text, doc: null, causes: causes.map((c) => ({ ...c, fixed: false })) };

  let doc = parse(text);
  if (!doc) {
    doc = parse(stripJsonc(text));
    if (doc && !isDoc(doc.servers)) add("comma"); // VS Code reads both
    if (!doc) {
      doc = reshaped(text);
      if (!doc) return null;
      add("shape");
    }
  }
  for (const list of listsOf(doc)) for (const [name, s] of Object.entries(list)) if (runs(s) && typeof s.args === "string") (s.args = words(s.args)), add("argsText", { server: name });
  if (isDoc(doc.servers) && !doc.mcpServers) add("vscode", { sure: false, fixed: false });
  else if (text.startsWith("{") && !doc.mcpServers && !doc.projects && !runs(doc) && Object.values(doc).some(runs)) add("wrapper", { sure: false });
  return { text: causes.some((c) => c.sure) ? JSON.stringify(doc) : text, doc, causes };
}
const words = (line: string) => line.trim().split(/\s+/).filter(Boolean);

const servers = (text: string): Servers => {
  try {
    return readPasted(text);
  } catch {
    return [];
  }
};

export function readBroken(source: string): Reading {
  const listed = fromList(source);
  if (listed) return listed;
  const read = (text: string): Omit<Reading, "problem"> | null => {
    const file = readFile(text);
    const found = servers(file?.text ?? text);
    return found.length ? { config: file?.text ?? text, json: !!file?.doc, servers: found, causes: file?.causes ?? [] } : null;
  };
  const whole = read(source);
  if (whole) return { problem: null, ...whole };
  // An error message with a config under it.
  const at = source.search(/^\s*(?:\{|["“][^"“”\n]+["”]\s*:\s*\{|\[mcp_servers\.)/m);
  const part = at > 0 ? read(source.slice(at)) : null;
  if (part) return { problem: readError(source.slice(0, at)), ...part };
  return { problem: readError(source), config: null, json: false, servers: [], causes: [] };
}

// A place left for the reader's own value: <folder>, YOUR_API_KEY, /path/to/files, /Users/username.
const BLANK = /<[a-z][^<>]*>|^your[-_ ]|(^|[\\/=\s])(path[\\/]to|absolute[\\/]path)([\\/]|$)|[\\/](username|your[-_]?(user)?[-_]?name)([\\/]|$)|[-_]here$|^(x{3,}|\.{3}|…)$|^(sk|ghp|pk)[-_](x{3,}|\.{3}|your)/i;
const RUNNERS = /^(npx|bunx|pnpx|uvx|uv|pipx|node|bun|deno|python3?|docker|podman|npm|pnpm|yarn)$/;
const SCRIPT = /^(node|bun|deno|tsx|ts-node|python3?)$/;

// needs: what the registry says it cannot run without. address: where DuoM knows the server, when that is not the one asked about.
export type Answer = { gone?: "package" | "version" | null; needs?: string[]; address?: string | null };
type About = { system: System; problem: Problem | null; json: boolean; answer: Answer | null; to?: string };

// One server: what stops it, and the same server written right. to: the package with a version that exists.
export function mend(name: string, was: Server, { system, problem, json, answer, to }: About): { server: Server; causes: Cause[] } {
  const causes: Cause[] = [];
  const add = (id: CauseId, sure: boolean, fixed: boolean, v?: string) => causes.push({ id, server: name, ...(v !== undefined && { v }), sure, fixed });
  let s: Server = { ...was };

  if (s.command && /^https?:\/\/\S+$/i.test(s.command)) {
    const { command, args: _, ...rest } = s;
    add("urlCommand", true, true);
    s = { type: "http", url: command, ...rest };
  }
  if (s.command && /\s/.test(s.command.trim()) && RUNNERS.test(base(words(s.command)[0]))) {
    add("oneWord", true, true);
    const [command, ...args] = words(s.command);
    s = { ...s, command, args: [...args, ...(s.args ?? [])] };
  }
  const glued = s.args?.find((a) => typeof a === "string" && /^(-y|--yes|--from|run) \S/.test(a));
  if (glued !== undefined) {
    add("oneArg", true, true, String(glued));
    s = { ...s, args: s.args?.flatMap((a) => (a === glued ? words(String(a)) : [a])) };
  }

  const values = [...(s.args ?? []).map(String), s.url ?? ""].filter((a) => BLANK.test(a)).map((a) => /<[a-z][^<>]*>/i.exec(a)?.[0] ?? a);
  const unfilled = (box?: Record<string, unknown> | null) => Object.entries(box ?? {}).flatMap(([k, v]) => (typeof v === "string" && BLANK.test(v.replace(/^Bearer /i, "")) ? [k] : []));
  const blanks = [...values, ...unfilled(s.env), ...unfilled(s.headers)];
  if (blanks.length) add("blank", true, false, blanks.join(", "));
  const needs = answer?.needs ?? [];
  const left = Object.entries({ ...s.env, ...s.headers }).flatMap(([k, v]) => (typeof v === "string" && !v.trim() ? [k] : []));
  const absent = needs.filter((k) => !(k in (s.env ?? {})));
  if (left.length || absent.length) add("empty", left.some((k) => needs.includes(k)), false, [...left, ...absent].join(", "));

  const cmd = base(s.command);
  const first = SCRIPT.test(cmd) ? (s.args ?? []).map(String).find((a) => !a.startsWith("-") && a !== "run") : s.command;
  if (first && /^(~|\.{1,2})[\\/]/.test(first)) add("home", first.startsWith("~"), false, first);

  if (/^(docker|podman)$/.test(cmd) && s.args) {
    const args = s.args.map(String);
    const { key } = identify(s);
    const image = args.findIndex((a) => ociKey(a) === key);
    const run = args.indexOf("run");
    if (run >= 0 && image > run) {
      const before = args.slice(run + 1, image);
      const short = (a: string) => /^-[a-zA-Z]+$/.test(a);
      const input = before.some((a) => a === "--interactive" || (short(a) && a.includes("i")));
      const tty = before.some((a) => a === "--tty" || (short(a) && a.includes("t")));
      const kept = before.flatMap((a) => (a === "--tty" || a === "-t" ? [] : [short(a) ? a.replace("t", "") : a]));
      if (tty) add("dockerTty", true, true);
      if (!input) add("dockerInput", true, true);
      if (tty || !input) s = { ...s, args: [...args.slice(0, run + 1), ...(input ? [] : ["-i"]), ...kept, ...args.slice(image)] };
    }
  }

  // The package as the config names it, as in lib/check-config.ts: a private name or a path is never looked up, so it never gets here.
  const { key } = identify(s);
  const spec = answer?.gone ? (s.args ?? []).map(String).find((a) => identify({ command: key?.startsWith("pypi:") ? "uvx" : "npx", args: [a] }).key === key) : undefined;
  if (answer?.gone === "package") add("noPackage", true, false, spec ?? key?.replace(/^\w+:/, ""));
  if (answer?.gone === "version" && spec) {
    add("noVersion", true, !!to, spec);
    if (to) s = { ...s, args: s.args?.map((a) => (a === spec ? to : a)) };
  }
  if (answer?.address) {
    const moved = (u: string) => u.replace(/\/(sse|mcp)\/?(?=$|[?#])/, `/${answer.address?.endsWith("/sse") ? "sse" : "mcp"}`);
    const isUrl = (a: unknown): a is string => typeof a === "string" && /^https?:\/\//.test(a);
    const url = s.url ?? s.args?.find(isUrl);
    if (url && moved(url) !== url) {
      add("address", false, true, moved(url).replace(/[?#].*$/, ""));
      s = s.url ? { ...s, url: moved(s.url), ...(s.type === "sse" && { type: "http" }) } : { ...s, args: s.args?.map((a) => (isUrl(a) ? moved(a) : a)) };
    }
  }
  if (s.url && s.type === "sse" && /\/mcp\/?$/.test(s.url)) {
    add("sse", false, true);
    s = { ...s, type: "http" };
  } else if (json && s.url && !s.type) {
    add("type", false, true);
    s = { type: /\/sse\/?$/.test(s.url) ? "sse" : "http", ...s };
  }
  if (problem?.id === "program" && problem.v === "npx" && system === "win32" && base(s.command) === "npx") {
    add("winNpx", false, true);
    s = { ...s, command: "cmd", args: ["/c", "npx", ...(s.args ?? [])] };
  }
  return { server: s, causes };
}

// The servers as they were meant, to check them: with the whole command in one field the package in it would not be seen.
export const meant = (r: Reading): Servers => r.servers.map((s) => ({ ...s, server: mend(s.name, s.server, { system: "linux", problem: null, json: r.json, answer: null }).server }));

// asked: the reader has a server that does not connect. changed: the lines of the text that are new.
export type Why = Pick<Reading, "problem" | "states" | "causes"> & { asked: boolean; fixed: { text: string; whole: boolean; changed: number[] } | null };

// checked: DuoM's answers about meant(r), in the same order.
export async function diagnose(r: Reading, checked: Pick<Checked, "name" | "pin" | "answer">[], system: System, ask: typeof fetch = fetch): Promise<Why> {
  const gone = checked.filter((c) => c.answer?.gone === "version");
  const rows = gone.length ? await pinRows(gone, ask) : [];
  const mended = r.servers.map((s, i) => {
    const problem = r.states ? r.states[s.name] : r.problem;
    if (r.states && !problem) return { server: s.server, causes: [] };
    const { answer = null, pin } = checked[i] ?? {};
    return mend(s.name, s.server, { system, problem, json: r.json, answer, to: rows.find((x) => x.from.key === pin?.key && x.from.spec === pin.spec)?.to });
  });
  const causes = [...r.causes, ...mended.flatMap((m) => m.causes)];
  const fixed = fixedText(r, mended.map((m) => m.server));
  const lines = (x: unknown) => JSON.stringify(x, null, 2).split("\n").map((l) => l.trim().replace(/,$/, ""));
  const before = new Set([...lines(r.config && (parse(r.config) ?? parse(stripJsonc(r.config)))), ...lines(r.servers.map((s) => s.server))]);
  return { asked: !!r.problem || !!r.states, problem: r.problem, states: r.states, causes, fixed: fixed && { ...fixed, changed: fixed.text.split("\n").flatMap((l, i) => (before.has(l.trim().replace(/,$/, "")) || !/\w/.test(l) ? [] : [i])) } };
}

// The config with the servers written right. whole: it replaces the old text; otherwise it is only the servers that changed, for
// a file with comments, or ~/.claude.json, which Claude Code rewrites while it runs. null: nothing to write, or it is said in words.
export function fixedText({ config, json, servers: old, causes, states }: Reading, now: Server[]): { text: string; whole: boolean } | null {
  const changed = old.flatMap((s, i) => (JSON.stringify(s.server) === JSON.stringify(now[i]) ? [] : [[s.name, now[i]] as const]));
  const written = causes.some((c) => c.fixed && c.sure);
  if (!changed.length && !written) return null;
  if (states) return { text: JSON.stringify({ mcpServers: Object.fromEntries(changed) }, null, 2), whole: false };
  const doc = json && config ? (parse(config) ?? parse(stripJsonc(config))) : null;
  if (!doc) return null;
  const vscode = isDoc(doc.servers) && !doc.mcpServers;
  if (doc.projects || (vscode && !parse(config ?? ""))) return changed.length ? { text: JSON.stringify({ [vscode ? "servers" : "mcpServers"]: Object.fromEntries(changed) }, null, 2), whole: false } : null;
  const names = Object.fromEntries(old.map((s, i) => [s.name, now[i]]));
  const box = vscode ? "servers" : "mcpServers";
  return { text: JSON.stringify({ ...(isDoc(doc[box]) ? doc : {}), [box]: names }, null, 2), whole: true };
}
