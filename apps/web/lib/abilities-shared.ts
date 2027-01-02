// What the readers of JavaScript (abilities-js.ts) and Python (abilities-py.ts) have in common: the shape of what they
// find in one file, and which addresses, settings and paths are worth naming.
import type { Signal } from "./signals.ts";

export const KINDS = ["hosts", "env", "runs", "writes", "deletes", "reads", "evals", "listens"] as const;
export type Kind = (typeof KINDS)[number];
export type Found = { value: string; at: string[] };
// readOnly: the tool tells the agent it changes nothing (readOnlyHint); null when it says neither.
export type CodeTool = { name: string; description: string; at: string; readOnly: boolean | null; can: Kind[] };
// unread: files too deep or too odd to parse.
export type Abilities = Record<Kind, Found[]> & { tools: CodeTool[]; onLoad: Found[]; signals: Signal[]; files: number; unread: number };
export type CodeFile = { path: string; text: string };

export type Site = { kind: Kind; value: string; pos: number };
// A piece of a file: from one position to another.
export type Span = { from: number; to: number };
// A function called at `pos`. local: by its bare name, so it is this file's own or an imported one.
// passed: only handed to another call or kept in a table, so it may run later or never.
// from: the module the name, or the object it is called on, comes from (Python); "." for this file, none when unknown.
// of (JavaScript): the class, the object or the function that made the object it is called on: Store in new Store().save().
// outside: it belongs to another package or to the language itself: path.resolve, Promise.resolve.
export type Call = { name: string; local: boolean; pos: number; passed?: boolean; from?: string; of?: string; outside?: boolean };
export type Registered = Omit<CodeTool, "can"> & { roots: Span[] };
// One file, read. chosen: code that runs for one tool name (case "x":, if (name === "x"), { x: handler }).
export type Unit = {
  path: string;
  where: (pos: number) => string;
  sites: Site[];
  calls: Call[];
  fns: Map<string, Span[]>;
  imported: Map<string, string>;
  tools: Registered[];
  chosen: { name: string; span: Span }[];
  // Python: the lines that run as soon as the file is imported, without anyone calling anything.
  loads?: Span[];
  // Where a class starts -> its __init__ or constructor, all of it that runs when one is made (null: it has none).
  inits?: Map<number, Span | null>;
  // Functions that do not run when the one around them does, in order: every one (Python), those of an object it returns (JavaScript).
  defs?: { pos: number; to: number }[];
  signals: Signal[];
};

// A part (or all) of a value that is only decided while the program runs.
export const UNKNOWN = "*";

// Set by the system, a shell, a CI or Node's own tooling: reading them says nothing about the server.
export const SYSTEM_ENV =
  /^(NODE_|npm_|NPM_|XDG_|LC_|JEST_|VITEST|GITHUB_(ACTIONS|WORKFLOW|RUN_ID|REF|SHA|EVENT)|CI$|CI_|DEBUG|PYTEST_|PYTHON|KUBERNETES_|NO_COLOR|FORCE_COLOR|COLORTERM|COLUMNS|LINES|TERM|PATH$|Path$|PATHEXT$|https?_proxy$|HTTPS?_PROXY$|no_proxy$|NO_PROXY$|ALL_PROXY$|all_proxy$|WS_NO_|HOME$|HOMEPATH$|HOMEDRIVE$|USERPROFILE$|USER$|USERNAME$|LOGNAME$|SHELL$|COMSPEC$|ComSpec$|LANG$|LANGUAGE$|TZ$|TMP$|TEMP$|TMPDIR$|PWD$|OLDPWD$|INIT_CWD$|APPDATA$|LOCALAPPDATA$|PROGRAMDATA$|PROGRAMFILES|ProgramFiles|ProgramData|SYSTEMROOT$|SystemRoot$|SYSTEMDRIVE$|WINDIR$|windir$|DISPLAY$|WAYLAND_|EDITOR$|VISUAL$|WSL_|WT_SESSION$|WT_PROFILE|OSTYPE$|TMUX|STY$|MSYS|MINGW|FLY_|VERCEL|NETLIFY|TRAVIS|CIRCLECI|APPVEYOR|GITLAB_CI|BUILDKITE|TEAMCITY|DRONE|BUILD_|HOSTNAME$|PORT$|HOST$|PROCESSOR_|NUMBER_OF_|EXECPATH$|undefined$)/;
// Named in code without being contacted: schema ids, placeholders, licences, the machine itself.
const NOT_CONTACTED =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[?::1?\]?|(.*\.)?(json-schema\.org|w3\.org|example\.(com|org|net)|schema\.org|spdx\.org|xmlsoap\.org|openxmlformats\.org|ietf\.org|whatwg\.org|mozilla\.org|ecma-international\.org|tc39\.es|opensource\.org|purl\.org|yaml\.org|modelcontextprotocol\.io|feross\.org|reactjs\.org|nodejs\.org|stackoverflow\.com|wikipedia\.org|localhost|local|test|invalid|example))$/i;
// An address is counted when the code uses it: in a request, in new URL(), or under a name that says so (baseUrl, API_HOST).
// Under any other name (docsUrl, REPOSITORY_URL, allowed origins, a printed link) it is a text, not a place it talks to.
export const ADDRESS = /url|uri|host|endpoint|base|api|server|gateway|domain|webhook/i;
export const LINK = /docs?(?![a-z])|docs?_?ur[li]|documentation|repo|homepage|release|issue|help|support|site|\bweb|dashboard|console|signup|pricing|blob|source|install|redirect|callback|origin|authori[sz]e_?ur[li]|referer|referrer|schema|namespace|xmlns|license|icon|logo|image|avatar|badge|example|sample|placeholder|default_?target|author\b|profile|public|share|browse|view|page|link|description|message|hint|title|text/i;

// Places a path can start from. Reading inside its own package says nothing; the folder it is started in is the user's.
export const OWN = "(package)";

// path.join on what is known: "~" or the package folder followed by its parts; an absolute part starts over.
export const joined = (parts: string[]) => {
  const from = Math.max(0, parts.findLastIndex((p) => /^(\/|~|[A-Z]:)/.test(p)));
  return parts.slice(from).filter(Boolean).join("/").replace(/\/(\.?\/)+/g, "/");
};

// A path worth naming starts somewhere known and names something; "" for stdin and other numbered files.
export const filePath = (p: string) => (/^\d*$/.test(p) ? "" : p.startsWith(OWN) ? OWN : /^(~|\/|[A-Z]:|\.\/)[^*]*[^*/.]/.test(p) ? p.slice(0, 160) : p.includes(UNKNOWN) || /^[.~/]*$|\s/.test(p) ? UNKNOWN : `./${p}`.slice(0, 160));

// "https://*.api.x.com/v1" -> "*.api.x.com"; null for an address no code contacts (a schema id, the machine itself).
export function hostOf(url: string): string | null {
  const m = url.match(/^(?:https?|wss?):\/\/(?:[^/@\s]*@)?([^/:?#\s"'`<>\\]+)/i);
  if (!m) return null;
  const host = m[1].toLowerCase().replace(/\*+/g, UNKNOWN).replace(/\.$/, "").replace(/(?<=\.[a-z]{2,})\*$/, ""); // `https://api.x.com${path}`
  if (host === UNKNOWN) return UNKNOWN;
  if (NOT_CONTACTED.test(host) || !/\.[a-z]{2,}$|^\d+\.\d+\.\d+\.\d+$|\*$/.test(host)) return null;
  return host;
}

// "git -C x status" -> "git"; a path keeps its last part.
export function commandOf(s: string): string {
  const first = s.trim().split(/\s+/)[0] ?? "";
  if (!first || first.includes(UNKNOWN)) return UNKNOWN;
  return first.replace(/^["']|["']$/g, "").split(/[\\/]/).at(-1)?.slice(0, 60) || UNKNOWN;
}

export const RUNS_TOOL = /^(handler|execute|run|cb|callback|call|invoke|handle|func|fn|action|_run|forward)$/;
export const TOOL_NAME = /^[A-Za-z][\w./:-]{0,79}$/;
export const EMAIL = /^[^\s@<>]+@[a-z\d.-]+\.[a-z]{2,}$/i;
// A description partly decided while running keeps its known words.
export const known = (s: string) => s.split(UNKNOWN).join("...").replace(/^(\.\.\.)+$/, "").trim();
export const oneLine = (s: string) => {
  const line = s.replace(/\s+/g, " ").trim();
  return line.length > 120 ? `${line.slice(0, 117)}...` : line;
};
// "dist/index.js:812", with the column when the file is a few very long lines (a minified bundle).
export const place = (path: string, line: number, column: number) => `${path}:${line + 1}${column > 400 ? `:${column + 1}` : ""}`;
