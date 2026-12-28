// Reading MCP configs and looking their servers up, without touching files: shared by `duom audit`, the GitHub Action
// and the website's /check page, so nothing here may import from node.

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
export function parseTomlServers(text, rest) {
  const servers = {};
  let cur = null;
  const lines = text.split(/\r?\n/);
  const uncomment = (line) => line.replace(/"(?:[^"\\]|\\.)*"|'[^']*'|#.*/g, (part) => part.startsWith("#") ? "" : part);
  const str = (v) => (v.startsWith("'") ? v.slice(1, -1) : JSON.parse(v));
  const value = (v) => {
    v = v.trim();
    if (v.startsWith("[")) return [...v.matchAll(/"(?:[^"\\]|\\.)*"|'[^']*'/g)].map((m) => str(m[0]));
    if (v.startsWith("{")) return Object.fromEntries([...v.matchAll(/([\w-]+|"[^"]*")\s*=\s*("(?:[^"\\]|\\.)*"|'[^']*')/g)].map((m) => [m[1].replace(/"/g, ""), str(m[2])]));
    return /^("|')/.test(v) ? str(v) : v;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = uncomment(lines[i]).trim();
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
    const start = i;
    let v = kv[2];
    while (v.trim().startsWith("[") && (v.match(/\[/g) ?? []).length > (v.match(/\]/g) ?? []).length && i + 1 < lines.length) v += " " + uncomment(lines[++i]).trim();
    try {
      cur[kv[1]] = value(v);
      if (rest && kv[1] === "args" && Array.isArray(cur.args)) rest.fill(null, start, i + 1);
    } catch {
      // A value this reader does not understand is skipped, not guessed.
    }
  }
  return servers;
}

// Keep TOML outside the parsed argument lists verbatim for whole-file comparisons.
export function parseConfig(cfg, text) {
  if (cfg.format !== "toml") return { doc: JSON.parse(stripJsonc(text).trim() || "{}") };
  const rest = text.split(/\r?\n/);
  return { doc: parseTomlServers(text, rest), rest };
}

// Every server in one config file, as [{name, where, server}]. Claude Code also keeps servers per project in ~/.claude.json.
export function serversIn(cfg, text, doc = parseConfig(cfg, text).doc) {
  if (cfg.format === "toml") return Object.entries(doc).map(([name, server]) => ({ name, where: "", server }));
  const list = (obj, where) => Object.entries(obj && typeof obj === "object" ? obj : {}).map(([name, server]) => ({ name, where, server }));
  const out = list(doc?.[cfg.key], "");
  if (cfg.format === "claude") for (const [dir, p] of Object.entries(doc?.projects ?? {})) out.push(...list(p?.mcpServers, dir));
  return out;
}

export const base = (cmd) => String(cmd ?? "").split(/[\\/]/).pop().toLowerCase().replace(/\.(cmd|exe|bat|ps1)$/, "");
// Only a package name: npx also runs a folder, a git address or a file, and a path must never be sent.
const npmSpec = (s) => {
  const m = s.match(/^(@[\w.~-]+\/[\w.~-]+|[\w~-][\w.~-]*)(?:@(.+))?$/);
  return m && { name: m[1].toLowerCase(), version: m[2] };
};
const pySpec = (s) => {
  if (/^(git\+|https?:|\.|\/)/.test(s)) return null;
  const m = s.match(/^([A-Za-z0-9][\w.-]*)(?:\[[^\]]*\])?(?:(?:==|@)([\w.+-]+))?/);
  return m && { name: m[1].toLowerCase().replace(/_/g, "-"), version: m[2] };
};
const VALUE_FLAGS = new Set("-e --env -v --volume --name --network --net -p --publish --env-file -w --workdir -u --user --mount --entrypoint --platform -l --label -m --memory --cpus --add-host --pull --hostname -h --dns --restart --cap-add --cap-drop --device --tmpfs --ulimit --shm-size --gpus --runtime --security-opt --ipc --pid --log-driver --stop-signal".split(" "));
// A path part that looks like a personal token or id (Zapier, Arcade gateways ...), or a user:password@ before the host:
// such an address is never sent, and shown as ***.
const TOKENISH = /^((sk|pk|gw|key|tok)[-_]|[A-Za-z0-9_-]{24,}$)|(?=.*\d)(?=.*[a-z])[A-Za-z0-9_-]{16,}$/;
const hidePath = (u) => u.replace(/[?#].*$/, "").replace(/^(https?:\/\/)[^/]*@/i, "$1***@").replace(/(https?:\/\/[^/]+)(\/.*)?$/i, (m, host, path = "") => host + path.split("/").map((p) => (TOKENISH.test(p) ? "***" : p)).join("/"));
export const urlKey = (u) => "url:" + u.toLowerCase().replace(/^(https?:\/\/)?([^/]*@)?/, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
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
    return s ? { key: `pypi:${s.name}`, version: s.version === "latest" ? undefined : s.version, runs } : { runs, local: true };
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

// The words of every command in a text: quotes, a backslash (or ^ or backtick) at the end of a line, comments, && and ;.
// A backslash is otherwise kept, so Windows paths stay whole.
function commandsIn(text) {
  const out = [[]];
  let word = null;
  const end = () => (word !== null && out.at(-1).push(word), (word = null));
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const cont = /^[\\^`][ \t]*\r?\n/.exec(text.slice(i, i + 80));
    if (cont) end(), (i += cont[0].length - 1);
    else if (c === "'" || c === '"') {
      word ??= "";
      for (i++; i < text.length && text[i] !== c; i++) word += c === '"' && text[i] === "\\" && /["\\]/.test(text[i + 1] ?? "") ? text[++i] : text[i];
    } else if (c === "\\" && /["' ]/.test(text[i + 1] ?? "")) word = (word ?? "") + text[++i];
    else if (/[\n;|&]/.test(c) && !(c === "&" && word !== null && text[i + 1] !== "&")) end(), out.push([]);
    else if (/\s/.test(c)) end();
    else if (c === "#" && word === null) while (i + 1 < text.length && text[i + 1] !== "\n") i++;
    else word = (word ?? "") + c;
  }
  end();
  return out.filter((words) => words.length);
}

// Options of "<tool> mcp add" that are followed by a value (Claude Code, Codex, Antigravity, Gemini CLI).
const ADD_FLAGS = new Set("-t --type --transport -s --scope -e --env -H --header --url --client-id --callback-port --bearer-token-env-var --timeout --description --include-tools --exclude-tools".split(" "));
const isUrl = (s) => /^https?:\/\/\S+$/i.test(s ?? "");
const jsonServer = (text, name) => {
  try {
    const s = JSON.parse(text);
    return s && typeof s === "object" ? [{ name: name ?? String(s.name ?? "server"), server: s }] : [];
  } catch {
    return [];
  }
};

function fromAdd(words) {
  const env = {};
  const headers = {};
  let name, url;
  const server = (rest) => ({ ...rest, ...(Object.keys(env).length && { env }), ...(Object.keys(headers).length && { headers }) });
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const [, flag, inline] = w.match(/^(--?[\w-]+)(?:=(.*))?$/s) ?? [];
    if (flag && ADD_FLAGS.has(flag)) {
      const values = [inline ?? words[++i] ?? ""];
      // Claude Code takes several values after one --env or --header.
      const more = /^(-e|--env)$/.test(flag) ? /^\w+=/ : /^(-H|--header)$/.test(flag) ? /^[\w-]+:(?!\/\/)/ : null;
      while (more?.test(words[i + 1] ?? "")) values.push(words[++i]);
      for (const v of values) {
        const at = v.search(/^(-e|--env)$/.test(flag) ? /=/ : /:/);
        if (flag === "--url") url = v;
        else if (more && at > 0) (/^(-e|--env)$/.test(flag) ? env : headers)[v.slice(0, at)] = v.slice(at + 1).trim();
      }
    } else if (w === "--" || (name !== undefined && !flag && !isUrl(w))) {
      const [command, ...args] = words.slice(w === "--" ? i + 1 : i);
      return name && command ? [{ name, server: server({ command, args }) }] : [];
    } else if (flag) continue;
    else if (name === undefined) name = w;
    else url = w;
  }
  return name && isUrl(url) ? [{ name, server: server({ url }) }] : [];
}

// The servers an install command would add, as [{name, server}], without running it: "claude mcp add" and the same in Codex,
// Antigravity and Gemini CLI, "code --add-mcp", the npx, uvx or docker command itself, or the server's address. [] for anything else.
export function fromCommand(text) {
  return commandsIn(text).flatMap((words) => {
    if (/^[$>%]$/.test(words[0])) words = words.slice(1);
    const env = {};
    while (/^[A-Za-z_]\w*=/.test(words[0] ?? "")) {
      const [k, ...v] = words[0].split("=");
      env[k] = v.join("=");
      words = words.slice(1);
    }
    if (words[1] === "mcp" && words[2] === "add") return fromAdd(words.slice(3));
    if (words[1] === "mcp" && words[2] === "add-json") {
      const at = words.findIndex((w) => w.startsWith("{"));
      return at > 3 ? jsonServer(words[at], words[at - 1]) : [];
    }
    const added = words.indexOf("--add-mcp");
    if (added > 0) return jsonServer(words[added + 1] ?? "");
    let server = { command: words[0], args: words.slice(1), ...(Object.keys(env).length && { env }) };
    if (words.length === 1 && isUrl(words[0])) {
      const page = words[0].match(/^https?:\/\/(?:www\.)?(npmjs\.com\/package|pypi\.org\/project)\/((?:@[\w.-]+\/)?[\w.-]+)/i);
      if (/^https?:\/\/(www\.)?github\.com\//i.test(words[0])) return []; // a page about the server, not its address
      server = page ? { command: page[1][0] === "n" ? "npx" : "uvx", args: [page[2]] } : { url: words[0] };
    }
    const { key } = identify(server);
    return key ? [{ name: key.replace(/^\w+:/, "").replace(server.url ? /\/.*$/ : /^$/, ""), server }] : [];
  });
}

// The same command with the package's version written in, or null: no version known, one already set, or nothing to set it on.
export function pinned(text, id, version) {
  const [, kind, name] = id.key?.match(/^(npm|pypi):(.+)$/) ?? [];
  if (!kind || !version || id.version) return null;
  let runner = false; // a server is often named like its package, so only a word after npx or uvx counts
  for (const m of text.matchAll(/[^\s"']+/g)) {
    const bare = m[0].replace(/@latest$/, "");
    if (runner && (kind === "npm" ? npmSpec : pySpec)(m[0])?.name === name) return text.slice(0, m.index) + bare + (kind === "npm" ? "@" : "==") + version + text.slice(m.index + m[0].length);
    runner ||= /^(npx|bunx|pnpx|uvx|dlx|exec|run)(\.(cmd|exe))?$/i.test(m[0]);
  }
  return null;
}

const NPM_PIN = /^(@?[^@\s]+)(?:@(?:latest|\d+\.\d+\.\d+(?:[-+][\w.-]+)?))?$/;
const PY_PIN = /^([A-Za-z0-9][\w.-]*(?:\[[^\]]*\])?)(?:(?:==|@)(?:latest|\d[\w.+]*))?$/;

// The argument of a server that names this package, as it is written there, and the same with another version. null when
// there is none, or when it holds a range or a tag someone chose ("x@^1", "x@next", "x>=2"): that is theirs to change.
export function specOf(server, key) {
  const [, kind, name] = key.match(/^(npm|pypi):(.+)$/) ?? [];
  const spec = kind && (server.args ?? []).map(String).find((a) => (kind === "npm" ? npmSpec : pySpec)(a)?.name === name);
  return spec && (kind === "npm" ? NPM_PIN : PY_PIN).test(spec) ? spec : null;
}
export const withVersion = (spec, key, version) => (key.startsWith("npm:") ? spec.replace(NPM_PIN, `$1@${version}`) : spec.replace(PY_PIN, `$1==${version}`));

// A config or a command with some arguments changed (a Map from the old one to the new one) and every other character as it
// was: keys, comments, order, spaces. The caller reads the result again to see that only those changed.
export function rewritten(text, changes, accept) {
  // For one precise edit, the caller can prove which occurrence belongs to the chosen server.
  if (accept) {
    for (const [old, next] of changes) {
      for (let i = text.indexOf(old); i >= 0; i = text.indexOf(old, i + old.length)) {
        if (!['"', "'"].includes(text[i - 1]) || text[i - 1] !== text[i + old.length]) continue;
        const candidate = text.slice(0, i) + next + text.slice(i + old.length);
        if (accept(candidate)) return candidate;
      }
    }
    return text;
  }
  let out = "";
  let from = 0;
  const put = (at, old) => {
    out += text.slice(from, at) + changes.get(old);
    from = at + old.length;
  };
  const toml = /^\s*\[mcp_servers\./m.test(text);
  if (toml || /^[{"]/.test(stripJsonc(text).trim())) {
    // JSON or TOML: a whole string inside a list, once per list. A server or a variable can be named like its package.
    let last = null;
    for (const m of text.matchAll(toml ? /"(?:[^"\\\n]|\\.)*"|'[^'\n]*'/g : /"(?:[^"\\\n]|\\.)*"/g)) {
      const word = m[0].slice(1, -1);
      const inList = /[[,]\s*$/.test(text.slice(Math.max(0, m.index - 200), m.index)) && /^\s*[\],]/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 200));
      if (!inList || !changes.has(word) || (last !== null && !text.slice(last, m.index).includes("]"))) continue;
      put(m.index + 1, word);
      last = m.index;
    }
  } else {
    // A command: the first such word after npx, uvx and the like, on each line.
    let runner = false;
    for (const m of text.matchAll(/[\\^`][ \t]*\r?\n|\n|[^\s"']+/g)) {
      if (m[0] === "\n" || /^(&&|\|\|?|;)$/.test(m[0])) runner = false;
      else if (runner && changes.has(m[0])) put(m.index, m[0]), (runner = false);
      else runner ||= /^(.*[\\/])?(npx|bunx|pnpx|uvx|dlx|exec|run)(\.(cmd|exe))?$/i.test(m[0]);
    }
  }
  return out + text.slice(from);
}

const SECRET_NAME = /key|token|secret|password|passwd|credential|auth|bearer/i;

// The command line as printed: the value after a key-like flag (--api-key X, --token=X) and URL queries become ***.
export function shown(argv) {
  return argv
    .map((a, i) => (i > 0 && /^--?[\w-]+$/.test(argv[i - 1]) && SECRET_NAME.test(argv[i - 1]) ? "***" : a.replace(/^(--?[\w-]+=)(.+)$/, (m, k, v) => (SECRET_NAME.test(k) ? `${k}***` : m)).replace(/(https?:\/\/[^\s?#]+)[?#]\S*/g, "$1?***")))
    .join(" ");
}
const PLACEHOLDER = /^(\$\{.*\}|\$\w+|<.*>|\{\{.*\}\}|your[\w-]*|x{3,}.*|\*+|changeme|\s*)$/i;

// Folders too wide to hand to any server, worst first. Only the folder itself: one inside it is a choice someone made.
const HOME = String.raw`(?:~|\$\{?(?:env:)?(?:HOME|USERPROFILE|userHome)\}?|%USERPROFILE%|/root|(?:/Users|/home|(?:/mnt)?/c/Users|c:[\\/]+Users)[\\/]+[^\\/]+)`;
const WIDE = [
  ["local.open-computer", /^(\/|\/mnt\/c\/?|c:[\\/]*)$/i, "Your whole computer is open to it. List only the folders you use"],
  ["local.open-home", new RegExp(`^(${HOME}|/Users|/home|c:[\\\\/]+Users)[\\\\/]*$`, "i"), "Your whole home folder is open to it. List only the folders you use"],
  ["local.open-keys", new RegExp(`^${HOME}[\\\\/]+\\.(?:config[\\\\/]+)?(ssh|aws|gnupg|kube|gcloud)(?![\\w-])`, "i"), "A folder with secret keys is open to it"],
];

// The folders of this computer a config opens to a package or a container: what is written after the package's name, or
// mounted before the image's name (what comes after an image is inside the container). shortcut: a program already on this
// disk is not read, because where its own arguments start is unknown; add it when people ask.
function foldersOf(server, id) {
  const args = (server.args ?? []).map(String);
  const [, kind, name] = id.key?.match(/^(npm|pypi|oci):(.+)$/) ?? [];
  const at = kind ? args.findIndex((a) => (kind === "oci" ? ociKey(a) === id.key : (kind === "npm" ? npmSpec : pySpec)(a)?.name === name)) : -1;
  if (at < 0) return [];
  if (kind !== "oci")
    return args.slice(at + 1).flatMap((a, i) => {
      const [, flag = args[at + i], path = a] = a.match(/^(--?[\w-]+)=(.*)$/s) ?? [];
      // "--path /mcp" and "--prefix /" are part of a web address, not a folder.
      return /^-.*(path|prefix|route|endpoint|url)$/i.test(flag) && /^\/\w*$/.test(path) ? [] : [path];
    });
  return args.slice(0, at).flatMap((a, i) => {
    const mount = /^(-v|--volume|--mount)$/.test(args[i - 1] ?? "") ? a : a.match(/^(?:--volume=|--mount=|-v=?)(.+)$/)?.[1];
    const path = mount?.match(/(?:^|,)(?:src|source)=([^,]+)/)?.[1] ?? mount?.match(/^(\$\{[^}]*\}[^:]*|[a-z]:[\\/][^:]*|[^:]+):/i)?.[1];
    return path ? [path] : [];
  });
}

function openFolder(server, id) {
  const folders = foldersOf(server, id);
  for (const [ruleId, wide, message] of WIDE) {
    // An AWS server that gets ~/.aws only gets what it is for.
    const hit = folders.filter((p) => wide.test(p) && !(ruleId === "local.open-keys" && id.key.replace(/k8s/g, "kube").includes(p.match(wide)[1].toLowerCase())));
    if (hit.length) return [{ ruleId, severity: "medium", message, evidence: [...new Set(hit)].join(", ") }];
  }
  return [];
}

// Checks made here without asking DuoM. Never prints a value, only the name it was found under.
export function localSignals(server, id, scope) {
  const out = [];
  const literal = Object.entries({ ...(server.env ?? {}), ...(server.headers ?? {}) })
    .filter(([k, v]) => SECRET_NAME.test(k) && typeof v === "string" && v.length >= 8 && !PLACEHOLDER.test(v.replace(/^Bearer\s+/i, "")))
    .map(([k]) => k);
  const url = server.url ?? server.serverUrl ?? server.httpUrl;
  if (url && /[?&][^=]*(key|token|secret|auth)[^=]*=[^&]{8,}/i.test(url)) literal.push("a key in the address");
  // A project file usually goes into git with the code, so a key in it is likely to be shared. A pasted one could be either.
  if (literal.length)
    out.push({ ruleId: "local.key", severity: scope === "user" ? "info" : "medium", message: `A key is written in plain text in this ${scope === "project" ? "project file (often committed to git)" : "file"}`, evidence: literal.join(", ") });
  out.push(...openFolder(server, id));
  if (id.key && /^(npm|pypi):/.test(id.key) && !id.version) out.push({ ruleId: "local.unpinned", severity: "info", message: "No version pinned: it runs whatever release is newest each time it starts", evidence: id.runs });
  if (id.privateUrl) out.push({ ruleId: "local.private-url", severity: "info", message: "The address looks like it holds a personal token, so it was not sent to DuoM or shown in full", evidence: id.runs });
  if (id.local) out.push({ ruleId: "local.program", severity: "info", message: "Runs a program or script from this computer, which DuoM cannot look up", evidence: id.runs });
  return out;
}

const RANK = { high: 3, medium: 2, low: 1, info: 0 };
const VERSION_RULES = new Set(["code.known-vuln", "code.newer-release"]);

const malware = (ids) => ids.some((id) => id.startsWith("MAL-"));

// How many of the advisories a signal names only their maker has published so far, by the site's answer. "all": every one.
function fromMaker({ evidence = "" }, only, since) {
  const ids = evidence.match(/\b(?:GHSA|CVE|PYSEC|MAL)-[\w-]+/g) ?? [];
  const mine = ids.filter((id) => only.includes(id));
  if (!mine.length) return;
  const makerSince = sinceMaker(mine, since);
  return { makerOnly: mine.length === ids.length && !/ \+\d+$/.test(evidence) ? "all" : mine.length, ...(makerSince && { makerSince }) };
}

/**
 * When the oldest of these advisories was published, by the days the site gave; nothing when it left one out.
 * @param {string[]} ids @param {Record<string, string>} [days]
 * @returns {{ at: string, many: boolean } | undefined}
 */
export function sinceMaker(ids, days) {
  const at = ids.map((id) => days?.[id]).filter((d) => typeof d === "string" && Number.isFinite(Date.parse(d))).sort();
  return at.length && at.length === ids.length ? { at: at[0], many: at.length > 1 } : undefined;
}

// The signals for one server: DuoM's for the catalog entry, OSV's for the exact version run here, and the local checks.
export function signalsFor(f, r) {
  // The version run here was checked itself, and a version pinned here makes the registry's "not pinned" moot.
  const fromDuom = (r?.item?.signals ?? []).filter((s) => !(r.vulns && VERSION_RULES.has(s.ruleId)) && !(f.id.version && s.ruleId === "mcp.unpinned"));
  const vuln = r?.vulns?.length ? [{ ruleId: "local.vuln", severity: r.vulnLevel ?? "high", message: malware(r.vulns) ? "The version you run was reported as malware" : "The version you run has known security vulnerabilities", evidence: `${r.version}: ${r.vulns.slice(0, 5).join(", ")}${r.vulns.length > 5 ? ` +${r.vulns.length - 5}` : ""}` }] : [];
  const newest = r?.release;
  if (newest?.withdrawn) vuln.push({ ruleId: "local.withdrawn", severity: "medium", message: "Its maker marked this package as no longer supported, so new security problems may never be fixed", evidence: f.id.key.replace(/^npm:/, "https://www.npmjs.com/package/").replace(/^pypi:/, "https://pypi.org/project/") });
  // Only for a package DuoM doesn't list, with no version pinned: its newest release is what runs.
  if (newest?.vulns?.length) vuln.push({ ruleId: "code.known-vuln", severity: newest.vulnLevel ?? "high", message: malware(newest.vulns) ? "The newest release was reported as malware" : "The newest release has known security vulnerabilities", evidence: `${newest.version}: ${newest.vulns.slice(0, 5).join(", ")}` });
  const v = f.viaAnswer;
  if (v?.vulns?.length) vuln.push({ ruleId: "local.remote-vuln", severity: v.vulnLevel ?? "high", message: "mcp-remote, which connects to this server, has known security vulnerabilities in the version you run", evidence: `mcp-remote@${v.version}: ${v.vulns.slice(0, 5).join(", ")}` });
  // Only a note: DuoM itself names a version this new when it is the one that fixes a known problem.
  for (const [a, name] of [[r, ""], [v, "mcp-remote@"]]) if (a?.recent) vuln.push({ ruleId: "local.recent", severity: "info", message: "This version came out less than 7 days ago", evidence: `${name}${a.version}, ${a.recent.slice(0, 10)}` });
  const only = [r?.makerOnly, v?.makerOnly].flat();
  const since = { ...r?.makerSince, ...v?.makerSince };
  return [...vuln, ...fromDuom, ...localSignals(f.server, f.id, f.scope)].sort((a, b) => RANK[b.severity] - RANK[a.severity]).map((s) => ({ ...s, ...fromMaker(s, only, since) }));
}

/**
 * How much of one server DuoM's answer covers, for `duom audit` and duom.cloud/check alike. "full": DuoM lists it, and the
 * version written here is the one DuoM checked or was asked about. "part": not listed, but `version` was asked about, or
 * listed while `missed` (the version written here) was not. "none": `why`.
 * @returns {{ level: "full" | "part" | "none", why?: "private" | "local" | "failed" | "unlisted", version?: string, missed?: string }}
 */
export function coverage(f, r) {
  const { id } = f;
  const why = id.privateUrl ? "private" : !id.key ? "local" : !r ? "failed" : !r.item ? "unlisted" : undefined;
  if (why) {
    // A check of the relay does not establish anything about the remote address.
    if (id.via?.version && f.viaAnswer?.vulns) return { level: "part", why };
    if (r?.vulns && id.version) return { level: "part", why, version: id.version };
    if (r?.release?.vulns) return { level: "part", why, version: r.release.version };
    return { level: "none", why };
  }
  // Only npm and PyPI versions can be asked about, and not a range.
  if (/^(npm|pypi):/.test(id.key) && id.version && !r.vulns && id.version !== r.item.version) return { level: "part", missed: `${id.key.replace(/^\w+:/, "")}@${id.version}` };
  if (id.via && (!f.viaAnswer || (id.via.version && !f.viaAnswer.vulns))) return { level: "part", missed: id.via.version ? `mcp-remote@${id.via.version}` : "mcp-remote" };
  return { level: "full" };
}

// Asks DuoM about every server found: {results (same order, null when it did not answer), offline (why)}.
// One question per server, plus one for the mcp-remote version a remote server is reached through. The /check page shows
// these exact questions before sending, so this is the only place that decides what leaves the machine.
export const auditQueries = (found) => found.flatMap((f) => [...(f.id.key ? [{ f, q: { key: f.id.key, version: f.id.version } }] : []), ...(f.id.via ? [{ f, via: true, q: f.id.via }] : [])]);

export async function lookup(api, found, answers = new Map()) {
  // Keep answers by identity for one check and its retries. An address and its
  // mcp-remote package can fall in different batches and fail independently.
  const target = (x) => x.via ? x.f.id.via : x.f.id;
  const queries = auditQueries(found).filter((x) => !answers.has(target(x)));
  let offline = null;
  for (let i = 0; i < queries.length; i += 50) {
    const servers = queries.slice(i, i + 50).map((x) => x.q);
    try {
      const { results } = await api("/api/v1/audit", { servers });
      if (!Array.isArray(results) || results.length !== servers.length) throw new Error("Incomplete response");
      results.forEach((r, j) => {
        if (r && typeof r === "object" && !Array.isArray(r) && (r.key === undefined || r.key === servers[j].key)) answers.set(target(queries[i + j]), r);
        else offline ??= "Invalid server response";
      });
    } catch (e) {
      offline ??= e?.message || "Request failed";
    }
  }
  for (const f of found) if (f.id.via) f.viaAnswer = answers.get(f.id.via) ?? null;
  return { results: found.map((f) => answers.get(f.id) ?? null), offline };
}

// The version of a listed package that DuoM knows as good: the one it lists, or the clean release it found after it when that one has a known vulnerability.
export function goodVersion(f, item) {
  if (!item || !/^(npm|pypi):/.test(f.id.key ?? "")) return null;
  const has = (rule) => item.signals.find((s) => s.ruleId === rule);
  return (has("code.known-vuln") ? has("code.newer-release")?.evidence?.split("@").pop() : item.version) ?? null;
}

// May the command be shown again with a version written in? Not when something serious is known about the server, or when there
// is a key in it.
export const canPin = (f, sig) => /^(npm|pypi):/.test(f.id.key ?? "") && !f.id.version && !sig.some((s) => (s.severity === "high" && s.ruleId !== "code.known-vuln") || s.ruleId === "local.key" || s.ruleId === "local.withdrawn");
