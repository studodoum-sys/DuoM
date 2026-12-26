// Turns an official-registry server.json into copy-paste install configs per client.
// Formats checked against each client's docs, 2026-12: Cursor and LM Studio deeplinks (base64 inner server object),
// VS Code `vscode:mcp/install?<url-encoded {name, ...server}>`, Grok Build ~/.grok/config.toml + `grok mcp add`.
// Antigravity: antigravity.google/docs/mcp, and the file its own `agy mcp add` (1.5.29) writes is the one made here.
// Deeplinks can break with client updates, so the copyable snippet is always offered too.

export type Arg = { type: "positional" | "named"; name?: string; value?: string; valueHint?: string; default?: string; isRequired?: boolean };
export type KeyVar = { name: string; description?: string; isSecret?: boolean; isRequired?: boolean };
export type Pkg = {
  registryType: string;
  identifier: string;
  version?: string;
  transport?: { type: string };
  runtimeArguments?: Arg[];
  packageArguments?: Arg[];
  environmentVariables?: KeyVar[];
  fileSha256?: string; // mcpb only
};
export type Remote = { type: string; url: string; headers?: KeyVar[] };
export type ServerJson = {
  name: string;
  title?: string;
  description?: string;
  version: string;
  websiteUrl?: string;
  repository?: { url?: string };
  packages?: Pkg[];
  remotes?: Remote[];
  icons?: { src?: string }[];
};

// `vars`: every value this launch reads (env vars for a package, headers for a remote), with the publisher's
// descriptions, so the page lists what this exact option needs. `env`/`headers`: the ones that go into the config.
export type Launch =
  | { label: string; type: "stdio"; command: string; args: string[]; env: string[]; vars: KeyVar[] }
  | { label: string; type: "http" | "sse"; url: string; headers: string[]; vars: KeyVar[] };

// Named flags go in only when fixed by the publisher or required: servers list every optional flag they accept
// (one lists 60), and passing them empty would change behaviour. Positional args are usually required, so they stay.
const argv = (args: Arg[] = []) =>
  args.flatMap((a) => {
    if (a.type === "named") {
      if (!a.name || (a.value === undefined && !a.isRequired)) return [];
      const v = a.value ?? a.default ?? (a.valueHint ? `<${a.valueHint}>` : undefined);
      return v === undefined ? [a.name] : [a.name, v];
    }
    const v = a.value ?? a.default ?? (a.valueHint ? `<${a.valueHint}>` : undefined);
    return v === undefined ? [] : [v];
  });

export function launches(s: ServerJson): Launch[] {
  const out: Launch[] = [];
  for (const p of s.packages ?? []) {
    // shortcut: packages that serve HTTP locally need a separate start step; only stdio packages listed for now
    if (p.transport?.type && p.transport.type !== "stdio") continue;
    // Optional settings stay out of the snippet (some servers list dozens); the detail page lists them.
    const vars = p.environmentVariables ?? [];
    const env = vars.filter((e) => e.isRequired || e.isSecret).map((e) => e.name);
    const run = argv(p.runtimeArguments);
    const tail = argv(p.packageArguments);
    const id = p.identifier;
    // Always pin the version: an unpinned npx/uvx run is itself a risk signal (mcp.unpinned-npx).
    if (p.registryType === "npm")
      out.push({ label: "npx", type: "stdio", command: "npx", args: ["-y", ...run, p.version ? `${id}@${p.version}` : id, ...tail], env, vars });
    else if (p.registryType === "pypi")
      out.push({ label: "uvx", type: "stdio", command: "uvx", args: [...run, p.version ? `${id}==${p.version}` : id, ...tail], env, vars });
    else if (p.registryType === "oci") {
      const image = /:[^/]+$/.test(id) || !p.version ? id : `${id}:${p.version}`;
      out.push({ label: "Docker", type: "stdio", command: "docker", args: ["run", "-i", "--rm", ...run, ...env.flatMap((n) => ["-e", n]), image, ...tail], env, vars });
    }
  }
  for (const r of s.remotes ?? []) {
    const type = r.type === "sse" ? "sse" : "http";
    out.push({ label: type === "sse" ? "Remote (SSE)" : "Remote (HTTP)", type, url: r.url, headers: (r.headers ?? []).map((h) => h.name), vars: r.headers ?? [] });
  }
  return out;
}

// A server published as one .mcpb file, which Claude Desktop opens and installs itself (github.com/modelcontextprotocol/mcpb).
// Only release files on the two hosts the registry accepts, and Blender's own; a few entries name an .exe or a .zip, which it cannot open.
export const RELEASE_HOST = /^https:\/\/(github\.com|gitlab\.com|projects\.blender\.org)\//;
export type BundleFile = { url: string; file: string; sha256?: string };
export const bundleFiles = (s: ServerJson): BundleFile[] =>
  (s.packages ?? []).flatMap((p) =>
    p.registryType === "mcpb" && RELEASE_HOST.test(p.identifier) && /^[^?#\s]+\.mcpb$/.test(p.identifier)
      ? [{ url: p.identifier, file: p.identifier.slice(p.identifier.lastIndexOf("/") + 1), sha256: /^[0-9a-f]{64}$/i.test(p.fileSha256 ?? "") ? p.fileSha256 : undefined }]
      : [],
  );

type FileTarget = { format: "json" | "toml"; key?: string; path: { default: string; win32?: string; darwin?: string } };
type Method = "deeplink" | "command" | "snippet";

export const CLIENTS = [
  { id: "cursor", label: "Cursor", method: "deeplink", file: { format: "json", key: "mcpServers", path: { default: "~/.cursor/mcp.json" } } },
  {
    id: "vscode",
    label: "VS Code",
    method: "deeplink",
    file: { format: "json", key: "servers", path: { default: "~/.config/Code/User/mcp.json", win32: "%APPDATA%/Code/User/mcp.json", darwin: "~/Library/Application Support/Code/User/mcp.json" } },
  },
  { id: "lmstudio", label: "LM Studio", method: "deeplink", file: { format: "json", key: "mcpServers", path: { default: "~/.lmstudio/mcp.json" } } },
  { id: "claude-code", label: "Claude Code", method: "command", file: { format: "json", key: "mcpServers", path: { default: "~/.claude.json" } } },
  { id: "codex", label: "Codex", method: "command", file: { format: "toml", path: { default: "~/.codex/config.toml" } } },
  { id: "grok", label: "Grok Build", method: "command", file: { format: "toml", path: { default: "~/.grok/config.toml" } } },
  { id: "antigravity", label: "Antigravity", method: "snippet", file: { format: "json", key: "mcpServers", path: { default: "~/.gemini/config/mcp_config.json" } } },
  { id: "gemini", label: "Gemini CLI", method: "snippet", file: { format: "json", key: "mcpServers", path: { default: "~/.gemini/settings.json" } } },
] as const satisfies readonly { id: string; label: string; method: Method; file: FileTarget }[];
export type ClientId = (typeof CLIENTS)[number]["id"];
export const isClient = (id: string): id is ClientId => CLIENTS.some((c) => c.id === id);
// Where Antigravity's app keeps its servers: antigravity.google/docs/mcp, 2026-12-26.
export const ANTIGRAVITY_MENU = "Plugins > Installed > MCP Servers";
// Codex, Grok Build and Antigravity have no SSE transport.
export const runsIn = (client: string, l: Launch) => !(l.type === "sse" && ["codex", "grok", "antigravity"].includes(client));

// The server's name in the user's config. Most companies publish theirs as "com.notion/mcp": called "mcp", Notion and Slack
// would take each other's place, so a last part that says nothing is replaced by the maker's.
export const configKey = (s: ServerJson) => {
  const [space = "", last = space] = s.name.split("/");
  const maker = /^(mcp|server|mcp[-_]?server|remote)$/i.test(last) ? space.split(".").filter((x) => !/^(mcp|api|www)$/i.test(x)).pop() : undefined;
  return (maker || last).replace(/[^\w-]/g, "-");
};

const shq = (a: string) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `'${a.replace(/'/g, `'\\''`)}'`);
// Secrets never go into links or snippets: every value is left blank for the user to fill in.
const blanks = (names: string[]) => Object.fromEntries(names.map((n) => [n, ""]));
const opt = (k: string, names: string[]) => (names.length > 0 ? { [k]: blanks(names) } : {});
const tomlTable = (names: string[]) => `{ ${names.map((n) => `${JSON.stringify(n)} = ""`).join(", ")} }`;
const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

// The server object each JSON-config client stores under its key.
export function entry(client: ClientId, l: Launch): Record<string, unknown> {
  const stdio = l.type === "stdio";
  switch (client) {
    case "vscode":
    case "claude-code":
      return stdio ? { type: "stdio", command: l.command, args: l.args, ...opt("env", l.env) } : { type: l.type, url: l.url, ...opt("headers", l.headers) };
    case "gemini":
      return stdio
        ? { command: l.command, args: l.args, ...opt("env", l.env) }
        : { [l.type === "http" ? "httpUrl" : "url"]: l.url, ...opt("headers", l.headers) };
    case "antigravity":
      return stdio ? { command: l.command, args: l.args, ...opt("env", l.env) } : { serverUrl: l.url, ...opt("headers", l.headers) };
    default: // cursor, lmstudio
      return stdio ? { command: l.command, args: l.args, ...opt("env", l.env) } : { url: l.url, ...opt("headers", l.headers) };
  }
}

export function snippet(client: ClientId, name: string, l: Launch): string {
  if (client === "codex" || client === "grok") {
    const headerKey = client === "codex" ? "http_headers" : "headers";
    return [
      `[mcp_servers.${name}]`,
      ...(l.type === "stdio"
        ? [`command = ${JSON.stringify(l.command)}`, `args = ${JSON.stringify(l.args)}`, ...(l.env.length ? [`env = ${tomlTable(l.env)}`] : [])]
        : [`url = ${JSON.stringify(l.url)}`, ...(l.headers.length ? [`${headerKey} = ${tomlTable(l.headers)}`] : [])]),
    ].join("\n");
  }
  const key = (CLIENTS.find((c) => c.id === client)!.file as FileTarget).key!;
  return JSON.stringify({ [key]: { [name]: entry(client, l) } }, null, 2);
}

// One-line terminal command, or null when the client's CLI cannot express this server (use the snippet).
export function command(client: ClientId, name: string, l: Launch): string | null {
  const stdio = l.type === "stdio";
  const argv = stdio ? [l.command, ...l.args].map(shq) : [];
  switch (client) {
    case "claude-code":
      return stdio
        ? ["claude mcp add", name, ...l.env.map((n) => `-e ${n}=`), "--", ...argv].join(" ") // name first: -e and --header take several values, so a name after them is read as one more
        : ["claude mcp add --transport", l.type, name, l.url, ...l.headers.map((h) => `--header ${shq(`${h}: `)}`)].join(" ");
    case "grok":
      return stdio
        ? ["grok mcp add", name, ...l.env.map((n) => `-e ${n}=`), "--", ...argv].join(" ")
        : ["grok mcp add --transport", l.type, name, l.url, ...l.headers.map((h) => `--header ${shq(`${h}: `)}`)].join(" ");
    case "codex":
      if (stdio) return ["codex mcp add", name, ...l.env.map((n) => `--env ${n}=`), "--", ...argv].join(" ");
      // `codex mcp add --url` takes no custom headers and Codex has no SSE support: snippet only.
      return l.type === "http" && !l.headers.length ? `codex mcp add ${name} --url ${shq(l.url)}` : null;
    default:
      return null;
  }
}

// Windows PowerShell 5.1 drops a bare `--` before a native program, so the tool reads the server's own flags (npx -y)
// as its own; quoted, it survives (and bash reads '--' as --). Claude Code on native Windows also needs npx in cmd /c.
export function forWindows(cmd: string, client: ClientId): string {
  const i = cmd.indexOf(" -- ");
  if (i < 0) return cmd;
  const rest = cmd.slice(i + 4);
  return `${cmd.slice(0, i)} '--' ${client === "claude-code" && rest.startsWith("npx ") ? "cmd /c " : ""}${rest}`;
}

export function deeplink(client: ClientId, name: string, l: Launch): string | null {
  const e = entry(client, l);
  switch (client) {
    case "cursor":
      return `cursor://anysphere.cursor-deeplink/mcp/install?name=${encodeURIComponent(name)}&config=${encodeURIComponent(b64(JSON.stringify(e)))}`;
    case "vscode":
      return `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name, ...e }))}`;
    case "lmstudio":
      return `lmstudio://add_mcp?name=${encodeURIComponent(name)}&config=${encodeURIComponent(b64(JSON.stringify(e)))}`;
    default:
      return null;
  }
}

// The exact process that will run on the user's machine, shown next to every install button.
export const runs = (l: Launch) => (l.type === "stdio" ? [l.command, ...l.args].map(shq).join(" ") : `connects to ${l.url}`);

export const duomCommand = (serverName: string, client: ClientId) => `npx @duom/cli add ${serverName} --client ${client}`;

// Everything a client needs for one launch option; shared by the web page, the REST API and both MCP servers.
export function installOptions(s: ServerJson) {
  const name = configKey(s);
  return launches(s).map((l) => ({
    label: l.label,
    runs: runs(l),
    launch: l,
    clients: CLIENTS.map((c) => ({
      id: c.id,
      label: c.label,
      method: c.method,
      deeplink: deeplink(c.id, name, l),
      command: command(c.id, name, l),
      snippet: snippet(c.id, name, l),
      file: c.file,
      entry: c.file.format === "json" ? entry(c.id, l) : null,
      duom: duomCommand(s.name, c.id),
    })),
  }));
}
export type InstallOption = ReturnType<typeof installOptions>[number];
