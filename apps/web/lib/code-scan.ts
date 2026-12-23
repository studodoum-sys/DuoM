// Code-level risk signals for MCP servers, on top of the registry metadata (lib/signals.ts):
// ② known vulnerabilities from OSV.dev (npm and PyPI, pinned versions) and ① a static read of the npm or PyPI package's code.
// shortcut: Docker images (whole OS layers) are not read; their servers show "code not visible".
import { and, eq, inArray, isNull, or, sql, desc, ne } from "drizzle-orm";
import type { Db } from "../db/client";
import { items } from "../db/schema.ts";
import { PIPE_RUN, SECRET, SENDER } from "./content/skill-scan.ts";
import type { CodeFile } from "./abilities-shared.ts";
import { fetchPackage, type PackageType } from "./package-fetch.ts";
import { unzip } from "./zip.ts";
import { createHash } from "node:crypto";
import { z } from "zod";
import { signalSummary } from "./derive.ts";
import { RELEASE_HOST, type ServerJson } from "./install-config.ts";
import { scanMetadata, type Signal } from "./signals.ts";
import { fetchTools, openRemote } from "./tools.ts";
import { FIX_GRACE } from "./maker.ts";
import { releasesOf } from "./releases.ts";
import { timeLimit } from "./time-limit.ts";
import { PRE } from "./versions.ts";
import { type Dep, type DepVuln, depKey, depSignals, fixedOnlyInNewerMajor, resolveDeps } from "./deps.ts";
import { affecting, asOsv, type MakerAdvisory, makerAdvisories, packageKey } from "./maker-advisories.ts";
import { MALWARE } from "./malware.ts";
import { within } from "./within.ts";

const CODE = /\.(c|m)?js$|(?<!\.d)\.ts$/i;
const INSTALL_HOOKS = ["preinstall", "install", "postinstall"];
// Decoding a hidden payload and running it right away: rare in honest code, common in malware.
const DECODE_RUN = /\b(eval|Function)\s*\(\s*(atob|Buffer\.from|unescape|decodeURIComponent)\s*\(/;
const OBF_NAMES = /\b_0x[0-9a-f]{4,}\b/gi;
// In code, not in a string: the command must be handed to a process runner, the secret file actually read.
const RUNS = /\b(exec|execSync|spawn|spawnSync|execFile|execFileSync)\s*\(/;
const READS = /\b(readFile|readFileSync|createReadStream)\s*\(/;
// Security tools quote these patterns in comments, tests and example strings: only code that runs counts.
const NOT_RUN = /(^|\/)(tests?|__tests__|spec|fixtures?|examples?|demo)(\/|$)|\.(test|spec)\.[cm]?[jt]s$|(^|\/)demo\.[cm]?js$/i;
const COMMENT_LINE = /^\s*(\/\/|\*|\/\*)/;
const STRINGS = /(["'`])(?:\\.|(?!\1)[^\\])*\1/g;
// Written out so a text of several megabytes on one line (a bundled font or model) does not use up the regex stack.
const QUOTED = /"[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*'/g;
const TICK = /(?<!\\)`/g;
const OPENS_TPL = /(?<!\\)`\s*[{[]?\s*$/;
// Pushed out of sight, past the right edge of any editor.
const FAR_RIGHT = /[ \t]{200,}\S/;
const cut = (s: string) => (s.length > 120 ? `${s.slice(0, 117)}...` : s).trim();

// Pure: what the package's files and package.json scripts show.
export function scanPackage(files: CodeFile[], scripts: Record<string, string> = {}): Signal[] {
  const out: Signal[] = [];
  const once = new Set<string>();
  const add = (s: Signal) => void (once.has(s.ruleId) || (once.add(s.ruleId), out.push(s)));
  for (const hook of INSTALL_HOOKS) {
    const cmd = scripts[hook];
    if (!cmd) continue;
    if (PIPE_RUN.test(cmd)) add({ ruleId: "code.pipe-run", severity: "high", message: "Downloads a script from the internet and runs it", evidence: `package.json ${hook}: ${cut(cmd)}` });
    add({ ruleId: "code.install-script", severity: "low", message: "Runs its own script while being installed", evidence: `package.json ${hook}: ${cut(cmd)}` });
  }
  for (const f of files.filter((f) => CODE.test(f.path) && !NOT_RUN.test(f.path))) {
    // javascript-obfuscator output names everything _0x1a2b; bundlers (esbuild, terser) do not.
    if ((f.text.match(OBF_NAMES)?.length ?? 0) > 100)
      add({ ruleId: "code.obfuscated", severity: "medium", message: "Has obfuscated code that is hard to review", evidence: f.path });
    // Inside a template literal opened on an earlier line (a test case, a sample package.json), the text is a string too.
    // shortcut: backticks are counted outside '...' and "..." only; one inside a regex literal can still throw the count off.
    let tpl = false;
    f.text.split("\n").forEach((line, i) => {
      const closes = !tpl || line.search(TICK) >= 0;
      const rest = !tpl ? line : closes ? line.split(TICK).slice(1).join("`") : "";
      // Opens only when the line ends on the backtick (or "`{", "`[") so a nested or quoted backtick mid-line cannot desync it.
      if (closes) tpl = OPENS_TPL.test(rest) && (rest.replace(QUOTED, '""').match(TICK)?.length ?? 0) % 2 === 1;
      if (FAR_RIGHT.test(line)) add({ ruleId: "code.far-right", severity: "medium", message: "Has code hidden behind hundreds of blanks", evidence: `${f.path}:${i + 1}` });
      if (line.length > 2000) return; // minified bundles: one line holds everything, so same-line rules would mean nothing
      if (COMMENT_LINE.test(line)) return;
      const at = `${f.path}:${i + 1}: ${cut(line)}`;
      const code = rest.replace(STRINGS, '""');
      if (DECODE_RUN.test(code)) add({ ruleId: "code.decode-exec", severity: "high", message: "Decodes hidden text and runs it as code", evidence: at });
      if (PIPE_RUN.test(line) && RUNS.test(code)) add({ ruleId: "code.pipe-run", severity: "high", message: "Downloads a script from the internet and runs it", evidence: at });
      if (SENDER.test(line) && SECRET.test(line) && READS.test(line)) add({ ruleId: "code.exfil", severity: "high", message: "Sends secret files (.env, SSH or cloud keys) to a network address", evidence: at });
    });
  }
  return out;
}

// Python: the same signals in Python terms. Run checks use the line with its strings blanked; the command itself
// (curl ... | sh) and secret paths are read from the full line, as for npm.
// marshal.loads alone is how a compiler runs what it compiled (aleron 0.3.3); around a decoder or a written-out text it hides something.
const PY_DECODE_RUN = /\b(exec|eval)\s*\(\s*(base64\.\w*decode|b64decode|zlib\.decompress|marshal\.loads(?=\s*\(\s*(base64|b64decode|zlib|b?""))|bytes\.fromhex|codecs\.decode)\s*\(/;
const PY_RUNS = /\b(subprocess\.(run|call|Popen|check_output|check_call)|os\.(system|popen)|asyncio\.create_subprocess_(shell|exec))\s*\(/;
const PY_READS = /\bopen\s*\(|\.read_(text|bytes)\s*\(/;
const PY_SENDS = /\b(requests|httpx)\.(post|put)\s*\(|\burlopen\s*\(/;
const PY_OBF = /\b(pyarmor_runtime|__pyarmor__)\b/;
const PY_NOT_RUN = /(^|\/)(tests?|testing)\/|(^|\/)(test_[^/]*|[^/]*_test|conftest)\.py$/i;

// Pure: what a Python package's .py files show. sdistOnly: there is no wheel, so installing runs setup.py.
export function scanPython(files: CodeFile[], sdistOnly: boolean): Signal[] {
  const out: Signal[] = [];
  const once = new Set<string>();
  const add = (s: Signal) => void (once.has(s.ruleId) || (once.add(s.ruleId), out.push(s)));
  // Python runs the lines of a .pth file that begin with "import", in every program, whether or not it uses the package.
  for (const f of files) if (f.path.endsWith(".pth") && /^import[ \t]/m.test(f.text)) add({ ruleId: "code.python-start", severity: "medium", message: "Runs its own code every time Python starts", evidence: f.path });
  for (const f of files.filter((f) => f.path.endsWith(".py") && !PY_NOT_RUN.test(f.path))) {
    if (f.text.includes("\0")) {
      add({ ruleId: "code.disguised", severity: "medium", message: "Has a file named .py that is not Python text", evidence: f.path });
      continue;
    }
    if (sdistOnly && f.path === "setup.py")
      add({ ruleId: "code.install-script", severity: "low", message: "Runs its own script while being installed", evidence: f.path });
    let inDoc = false;
    f.text.split("\n").forEach((line, i) => {
      if (FAR_RIGHT.test(line)) add({ ruleId: "code.far-right", severity: "medium", message: "Has code hidden behind hundreds of blanks", evidence: `${f.path}:${i + 1}` });
      const quotes = (line.match(/"""|'''/g) ?? []).length;
      const wasDoc = inDoc;
      if (quotes % 2) inDoc = !inDoc;
      if (wasDoc || quotes || line.length > 2000 || /^\s*#/.test(line)) return; // docstrings and comments do not run
      const at = `${f.path}:${i + 1}: ${cut(line)}`;
      const code = line.replace(STRINGS, '""');
      if (PY_OBF.test(code)) add({ ruleId: "code.obfuscated", severity: "medium", message: "Has obfuscated code that is hard to review", evidence: at });
      if (PY_DECODE_RUN.test(code)) add({ ruleId: "code.decode-exec", severity: "high", message: "Decodes hidden text and runs it as code", evidence: at });
      if (PIPE_RUN.test(line) && PY_RUNS.test(code)) add({ ruleId: "code.pipe-run", severity: "high", message: "Downloads a script from the internet and runs it", evidence: at });
      if (PY_SENDS.test(code) && SECRET.test(line) && PY_READS.test(code)) add({ ruleId: "code.exfil", severity: "high", message: "Sends secret files (.env, SSH or cloud keys) to a network address", evidence: at });
    });
  }
  return out;
}

const getJson = async (url: string, init?: RequestInit) => {
  const res = await fetch(url, { ...init, headers: { "user-agent": "duom", ...init?.headers }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
  return res?.ok ? res.json().catch(() => null) : null;
};

// null: the package could not be downloaded, is over the size limits, or holds code the scanner can't take.
async function packageSignals(type: PackageType, id: string, version?: string): Promise<Signal[] | null> {
  const p = await fetchPackage(type, id, version);
  try {
    return p && timeLimit(20_000, () => (type === "npm" ? scanPackage(p.files, p.scripts) : scanPython(p.files, p.sdist)));
  } catch (e) {
    console.warn(`${type}:${id} could not be read: ${String(e)}`);
    return null;
  }
}

// An MCP bundle (.mcpb) is a zip of the server and its dependencies, from a GitHub or GitLab release. Only the server's own
// JavaScript or Python is read (dependencies are other packages); a bundle of native binaries has nothing to read: null.
const MAX_BUNDLE = 50 * 1024 * 1024;
const BUNDLED_DEPS = /(^|\/)(node_modules|site-packages|lib\/python[\d.]+|vendor|\.venv|venv)\//;
export async function mcpbCode(url: string, sha256?: string): Promise<Signal[] | null> {
  if (!RELEASE_HOST.test(url)) return null;
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) }).catch(() => null);
  if (!res?.ok || Number(res.headers.get("content-length") ?? 0) > MAX_BUNDLE) return null;
  const buf = new Uint8Array((await res.arrayBuffer().catch(() => null)) ?? new ArrayBuffer(0));
  if (!buf.length || buf.length > MAX_BUNDLE) return null;
  if (sha256 && createHash("sha256").update(buf).digest("hex") !== sha256.toLowerCase()) return null; // not the file the registry lists
  const entries = unzip(buf, 300 * 1024 * 1024);
  if (!entries) return null;
  const dec = new TextDecoder();
  const own = entries.filter((f) => !BUNDLED_DEPS.test(f.path) && f.data.length < 5_000_000);
  const js = own.filter((f) => CODE.test(f.path)).map((f) => ({ path: f.path, text: dec.decode(f.data) }));
  const py = own.filter((f) => f.path.endsWith(".py")).map((f) => ({ path: f.path, text: dec.decode(f.data) }));
  if (!js.length && !py.length) return null;
  return [...scanPackage(js), ...scanPython(py, false)];
}

type Query = { package: { name: string; ecosystem: "npm" | "PyPI" }; version: string };
// One batch call for many packages; each answer lists the vulnerability ids affecting that exact version: OSV's, then the
// ones only the maker published (lib/maker-advisories.ts).
export async function osvBatch(queries: Query[]): Promise<(string[] | null)[]> {
  if (!queries.length) return [];
  const [j, own] = await Promise.all([
    getJson("https://api.osv.dev/v1/querybatch", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ queries }) }),
    makerAdvisories().catch(() => null),
  ]);
  if (j?.results?.length !== queries.length) return queries.map(() => null); // answers belong to questions by their place
  return j.results.map((r: { vulns?: { id: string }[] }, i: number) => {
    const ids = (r.vulns ?? []).map((v) => v.id);
    const { version } = queries[i];
    // Without the makers' list, what OSV found still counts, but "nothing known" cannot be said.
    if (!own) return ids.length ? ids : null;
    return [...new Set([...ids, ...affecting(own, keyOf(queries[i]), version)])];
  });
}

const keyOf = ({ package: p }: Query) => packageKey(p.ecosystem === "npm" ? "npm" : "pypi", p.name);
// What DuoM knows about a version by itself. null, not an empty list: nothing known here does not make it clean.
export function knownHere(own: MakerAdvisory[], q: Query): string[] | null {
  const key = keyOf(q);
  const ids = [...MALWARE.filter((m) => m.key === key && m.versions.includes(q.version)).map((m) => m.id), ...affecting(own, key, q.version)];
  return ids.length ? ids : null;
}

// osvBatch for someone who is waiting: when OSV is down or takes longer than `ms`, DuoM's own knowledge still counts.
export async function osvSoon(queries: Query[], ms = 6000): Promise<(string[] | null)[]> {
  const [got, own] = await Promise.all([within(ms, osvBatch(queries).catch(() => null)), within(ms, makerAdvisories().catch(() => null))]);
  return queries.map((q, i) => got?.[i] ?? knownHere(own ?? [], q));
}

// An advisory's published severity as a signal level. Python's own database (PYSEC) and malware reports (MAL) carry none.
type Level = "high" | "medium" | "low";
const LEVELS: Record<string, Level> = { CRITICAL: "high", HIGH: "high", MODERATE: "medium", MEDIUM: "medium", LOW: "low" };
const ADVISORY = z.object({ id: z.string(), aliases: z.array(z.string()).nullish(), database_specific: z.object({ severity: z.unknown().optional() }).nullish() });

// The worst level among one version's advisories. One without a severity counts as high, unless it is another name for a
// rated one. null: an advisory could not be read.
export function vulnLevel(advisories: unknown[]): Level | null {
  const all = advisories.map((a) => ADVISORY.safeParse(a).data);
  const rated: Level[] = [];
  const names = new Set<string>();
  const open: string[][] = [];
  for (const a of all) {
    if (!a) return null;
    const level = LEVELS[String(a.database_specific?.severity).toUpperCase()];
    const ids = [a.id, ...(a.aliases ?? [])];
    if (level) {
      rated.push(level);
      ids.forEach((x) => names.add(x));
    } else open.push(ids);
  }
  if (!all.length || open.some((ids) => !ids.some((x) => names.has(x)))) return "high";
  return (["high", "medium", "low"] as const).find((l) => rated.includes(l)) ?? "high";
}

// One level per answer of osvBatch; null where there is no vulnerability or its severity could not be read (within `ms`).
export async function osvLevels(vulns: (string[] | null)[], ms?: number): Promise<(Level | null)[]> {
  const got = await osvAdvisories([...new Set(vulns.flatMap((v) => v ?? []))], ms);
  return vulns.map((v) => (v?.length ? vulnLevel(v.map((id) => got.get(id))) : null));
}

// The other ids of each advisory; none for one OSV did not answer about.
export async function osvAliases(ids: string[]) {
  const got = await osvAdvisories(ids);
  return new Map(ids.map((id) => [id, ADVISORY.safeParse(got.get(id)).data?.aliases ?? []]));
}

// Each advisory's full record, 10 at a time; null where OSV did not answer, and after `ms` the ones that came so far.
async function osvAdvisories(ids: string[], ms?: number) {
  const got = new Map<string, unknown>();
  const until = ms ? Date.now() + ms : Infinity;
  let i = 0;
  const all = makerAdvisories().catch(() => []).then((own) => Promise.all(Array.from({ length: 10 }, async () => {
    while (i < ids.length && Date.now() < until) {
      const id = ids[i++];
      got.set(id, asOsv(own, id) ?? (await getJson(`https://api.osv.dev/v1/vulns/${encodeURIComponent(id)}`)));
    }
  })));
  await (ms ? within(ms, all) : all);
  return got;
}

export const PINNED = /^\d+\.\d+\.\d+([-+][\w.-]+)?$/;

// a > b by major.minor.patch. Pre-release or odd versions (NaN parts) never count as newer.
export function newer(a: string, b: string) {
  const [x, y] = [a, b].map((v) => v.split(/[-+]/)[0].split(".").map(Number));
  if ([...x, ...y].some(Number.isNaN)) return false;
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}

// From npm's /latest or PyPI's /json answer: its version when newer than `listed`. A release its maker withdrew
// (deprecated on npm, yanked on PyPI) is not one to point people at.
export const RELEASE = z.object({ version: z.string(), deprecated: z.unknown().optional(), yanked: z.boolean().nullish() });
export function newerOf(answer: unknown, listed: string) {
  const r = z.union([z.object({ info: RELEASE }).transform((x) => x.info), RELEASE]).safeParse(answer);
  return r.success && !r.data.deprecated && !r.data.yanked && newer(r.data.version, listed) ? r.data.version : null;
}

// The registry's version is the package's newest release. release: the newest on npm or PyPI, null when unknown.
export const isCurrent = (listed: string, release: string | null) => release !== null && PINNED.test(listed) && !newer(release, listed);

// From the server.json in the server's repo: the version it names for this package, when the registry lags it and the
// package is already out (not past `released`). The maker bumped server.json but never ran mcp-publisher publish.
const REPO_JSON = z.object({ version: z.string().optional(), packages: z.array(z.object({ identifier: z.string(), version: z.string().optional() })).optional() });
export function repoVersionOf(answer: unknown, identifier: string, listed: string, released: string) {
  const r = REPO_JSON.safeParse(answer);
  const v = r.success ? (r.data.packages?.find((p) => p.identifier === identifier)?.version ?? r.data.version) : undefined;
  return v && newer(v, listed) && !newer(v, released) ? v : null;
}

const latestVersion = async ({ package: p }: Query): Promise<string | null> => {
  const j = p.ecosystem === "npm" ? await getJson(`https://registry.npmjs.org/${p.name.replace("/", "%2F")}/latest`) : (await getJson(`https://pypi.org/pypi/${encodeURIComponent(p.name)}/json`))?.info;
  return typeof j?.version === "string" ? j.version : null;
};

// Since when the entry could have listed a version without one of its vulnerabilities: from the first later release free
// of it, or from the day the vulnerability was published when that came later. A new release does not start it again.
// null: something was not answered.
export function fixedSince(ids: string[], later: { at: number; ids: string[] | null }[], published: Map<string, number>): number | null {
  if (later.some((r) => !r.ids)) return null;
  const since = Math.min(...ids.map((id) => Math.max(published.get(id) ?? Infinity, Math.min(...later.filter((r) => !r.ids?.includes(id)).map((r) => r.at)))));
  return Number.isFinite(since) ? since : null;
}

// For vulnerable versions: the package's latest release, when it is newer and OSV knows no vulnerability in it. The registry
// entry often lags the package (the author fixed it but never republished server.json), which the user should know.
export type Fix = { version: string; since: number | null };
async function fixedReleases(queries: Query[], vulns: (string[] | null)[]): Promise<Map<number, Fix>> {
  const hit = queries.flatMap((q, k) => (vulns[k]?.length ? [k] : []));
  const latest = await Promise.all(hit.map((k) => latestVersion(queries[k])));
  const fresh = hit.flatMap((k, j) => (latest[j] && newer(latest[j], queries[k].version) ? [{ k, q: { ...queries[k], version: latest[j] } }] : []));
  const ok = await osvBatch(fresh.map((x) => x.q));
  const clean = fresh.filter((_, j) => ok[j]?.length === 0);
  const published = new Map([...(await osvAdvisories([...new Set(clean.flatMap((x) => vulns[x.k] ?? []))]))].flatMap(([id, a]) => {
    const at = Date.parse(z.object({ published: z.string() }).safeParse(a).data?.published ?? "");
    return Number.isNaN(at) ? [] : [[id, at] as const];
  }));
  const fixes = new Map<number, Fix>();
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < clean.length) {
      const { k, q } = clean[i++];
      const all = (await releasesOf(q.package.ecosystem === "npm" ? "npm" : "pypi", q.package.name, 0)) ?? [];
      const later = all.filter((r) => !PRE.test(r.version) && Number.isFinite(r.at) && newer(r.version, queries[k].version)).slice(-1000); // OSV takes 1000 a call
      const ids = await osvBatch(later.map((r) => ({ ...q, version: r.version })));
      fixes.set(k, { version: q.version, since: fixedSince(vulns[k] ?? [], later.map((r, j) => ({ at: r.at, ids: ids[j] })), published) });
    }
  }));
  return fixes;
}
export const ECO = { npm: "npm", pypi: "PyPI" } as const;

// One OSV query per pinned npm or PyPI package; i is the row it belongs to.
const osvQueries = (rows: { serverJson: Pick<ServerJson, "packages"> | null }[]) =>
  rows.flatMap((r, i) => (r.serverJson?.packages ?? [])
    .filter((p) => (p.registryType === "npm" || p.registryType === "pypi") && p.version && PINNED.test(p.version))
    .map((p) => ({ i, q: { package: { name: p.identifier, ecosystem: ECO[p.registryType as "npm" | "pypi"] }, version: p.version! } as Query })));

const DEP_RULES = new Set(["code.dep-vuln", "code.dep-vuln-major"]);
const VULN_RULES = new Set(["code.known-vuln", "code.newer-release", ...DEP_RULES]);
// The signals of row n; ks lists the query indexes of that row (a row has a few packages, the run tens of thousands).
// old: the row's signals until now, for a fix whose date could not be looked up this time.
export function vulnSignals(queries: { i: number; q: Query }[], vulns: (string[] | null)[], levels: (Level | null)[], fixed: Map<number, Fix>, ks: number[], old: Signal[] = [], now = Date.now()): Signal[] {
  const out: Signal[] = [];
  for (const k of ks) {
    const { q } = queries[k];
    const ids = vulns[k];
    if (ids?.length)
      out.push({ ruleId: "code.known-vuln", severity: levels[k] ?? "high", message: ids.some((id) => id.startsWith("MAL-")) ? "This version was reported as malware" : "This version has known security vulnerabilities", ...(ids.length > 5 ? { advisoryIds: [...new Set(ids)].sort() } : {}), evidence: `${q.package.name}@${q.version}: ${ids.slice(0, 5).join(", ")}${ids.length > 5 ? ` +${ids.length - 5}` : ""}` });
    const fix = fixed.get(k);
    if (!fix) continue;
    const same = old.some((s) => s.ruleId === "code.known-vuln" && s.evidence.startsWith(`${q.package.name}@${q.version}: `));
    const before = same ? old.find((s) => s.ruleId === "code.newer-release" && s.evidence.includes(`: ${q.package.name}@`))?.evidence.match(/^since (\S+):/)?.[1] : undefined;
    const since = fix.since === null ? before : new Date(fix.since).toISOString().slice(0, 10);
    const ignored = !!since && now - Date.parse(since) >= FIX_GRACE;
    // Released CLIs read the version from the end of the evidence.
    out.push({ ruleId: "code.newer-release", severity: ignored ? "low" : "info", message: ignored ? "A fix has been out for over 30 days, but the registry still lists this vulnerable version" : "A newer version with no known vulnerabilities is out, but the registry still lists this one", evidence: `${since ? `since ${since}: ` : ""}${q.package.name}@${fix.version}` });
  }
  return out;
}
const byRow = (queries: { i: number }[]) => {
  const m = new Map<number, number[]>();
  queries.forEach((x, k) => m.set(x.i, [...(m.get(x.i) ?? []), k]));
  return m;
};

// The stored code signals that hold for the row's current version. Reading the code takes weeks to reach unpopular servers,
// but OSV is asked about all of them, so a vulnerability counts before that, as long as it names the version listed now.
export function liveCodeSignals(r: { version: string; codeCheckedVersion: string | null; codeSignals: Signal[] | null; serverJson: Pick<ServerJson, "packages"> | null }): Signal[] {
  const all = r.codeSignals ?? [];
  if (r.codeCheckedVersion === r.version) return all;
  const known = all.filter((s) => s.ruleId === "code.known-vuln" && r.serverJson?.packages?.some((p) => s.evidence.startsWith(`${p.identifier}@${p.version}: `)));
  const deps = all.filter((s) => DEP_RULES.has(s.ruleId)); // refreshVulns writes it for the current version only
  return [...(known.length ? [...known, ...all.filter((s) => s.ruleId === "code.newer-release")] : []), ...deps];
}

// Advisories often come out after a version was checked (a malicious release is usually reported days later), and the code
// check only runs again when the version changes. This asks OSV about every listed npm and PyPI version, its code read or
// not, downloading nothing, and swaps in the new known-vulnerability signals where they changed. Rows whose OSV answer
// failed keep what they had.
export async function refreshVulns(db: Db) {
  // Three fields per package, not the whole registry entry: ~29,000 rows a day against a 5 GB monthly traffic limit.
  const packages = sql<ServerJson["packages"]>`(select jsonb_agg(jsonb_build_object('registryType', p->'registryType', 'identifier', p->'identifier', 'version', p->'version')) from jsonb_array_elements(${items.serverJson}->'packages') p)`;
  const rows = (await db.select({ name: items.name, packages, codeSignals: items.codeSignals, version: items.version, deps: items.deps, depsVersion: items.depsVersion }).from(items)
    .where(and(eq(items.type, "mcp"), isNull(items.hiddenAt), sql`${items.kinds} && array['npm', 'pypi']::text[]`)))
    .map((r) => ({ ...r, serverJson: { packages: r.packages } }));
  const queries = osvQueries(rows);
  const vulns: (string[] | null)[] = [];
  for (let k = 0; k < queries.length; k += 1000) vulns.push(...(await osvBatch(queries.slice(k, k + 1000).map((x) => x.q)))); // OSV takes 1000 a call
  const fixed = await fixedReleases(queries.map((x) => x.q), vulns);
  const levels = await osvLevels(vulns);
  const failed = new Set(queries.flatMap((x, k) => (vulns[k] === null || (vulns[k].length && !levels[k]) ? [x.i] : [])));
  const ks = byRow(queries);
  // Direct dependencies resolved for the current version (refreshDeps), each distinct one asked once.
  const depsOf = (r: (typeof rows)[number]) => (r.deps && r.depsVersion === r.version ? r.deps : []);
  const unique = [...new Map(rows.flatMap(depsOf).map((d) => [depKey(d), d])).values()];
  const depVulns = new Map<string, string[] | null>();
  for (let k = 0; k < unique.length; k += 1000) {
    const part = unique.slice(k, k + 1000);
    const ids = await osvBatch(part.map((d) => ({ package: { name: d.name, ecosystem: ECO[d.system] }, version: d.version })));
    part.forEach((d, j) => depVulns.set(depKey(d), ids[j]));
  }
  // Which of those advisories a small update cannot fix: the fix is only in a newer major version.
  const advisories = await osvAdvisories([...new Set([...depVulns.values()].flatMap((v) => v ?? []))]);
  const found = new Map<string, DepVuln[] | null>(unique.map((d) => [depKey(d), depVulns.get(depKey(d))?.map((id) => ({ id, majorOnly: fixedOnlyInNewerMajor(advisories.get(id), d) })) ?? null]));
  const changed: string[] = [];
  const writes: { name: string; signals: Signal[] }[] = [];
  for (const [n, r] of rows.entries()) {
    if (failed.has(n)) continue;
    const old = r.codeSignals ?? [];
    const deps = depsOf(r);
    // An OSV answer missing for one of its dependencies: the old dependency signal stays.
    const dep = deps.some((d) => found.get(depKey(d)) === null)
      ? old.filter((s) => DEP_RULES.has(s.ruleId))
      : depSignals(deps, new Map(deps.map((d) => [depKey(d), found.get(depKey(d)) ?? []])));
    const next = [...old.filter((s) => !VULN_RULES.has(s.ruleId)), ...vulnSignals(queries, vulns, levels, fixed, ks.get(n) ?? [], old), ...dep];
    // Compared field by field: Postgres jsonb hands objects back with their keys reordered.
    const key = (ss: Signal[]) => ss.map((s) => [s.ruleId, s.severity, s.message, s.evidence, s.advisoryIds?.join(",")].join("\u0000")).sort().join("\n");
    if (key(next) === key(old)) continue;
    writes.push({ name: r.name, signals: next });
    changed.push(r.name);
  }
  await writeSignals(db, "code_signals", writes);
  if (changed.length) await mergeCodeSignals(db, changed);
  return { checked: rows.length, queries: queries.length, deps: unique.length, changed: changed.length, names: changed.slice(0, 20) };
}

// Direct dependencies (lib/deps.ts), for refreshVulns to ask OSV about. A row is due when its version changed, a week
// after its last resolve (ranges pick up new releases), or the next night when they could not be read. Call until remaining is 0.
export async function refreshDeps(db: Db, limit = 5000) {
  const packages = sql<ServerJson["packages"]>`(select jsonb_agg(jsonb_build_object('registryType', p->'registryType', 'identifier', p->'identifier', 'version', p->'version')) from jsonb_array_elements(${items.serverJson}->'packages') p)`;
  const due = and(eq(items.type, "mcp"), isNull(items.hiddenAt), sql`${items.kinds} && array['npm', 'pypi']::text[]`,
    sql`(${items.depsCheckedAt} is null or ${items.depsVersion} is distinct from ${items.version} or ${items.depsCheckedAt} < now() - interval '7 days' or (${items.deps} is null and ${items.depsCheckedAt} < now() - interval '8 hours'))`);
  const rows = await db.select({ name: items.name, version: items.version, packages }).from(items).where(due).orderBy(desc(items.popularity)).limit(limit);
  let failed = 0;
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < rows.length) {
      const r = rows[i++];
      const pkgs = (r.packages ?? []).flatMap((p): Dep[] => {
        const system = p.registryType;
        return (system === "npm" || system === "pypi") && p.version && PINNED.test(p.version) ? [{ system, name: p.identifier, version: p.version }] : [];
      });
      const found = await Promise.all(pkgs.map((p) => resolveDeps(p.system, p.name, p.version)));
      const deps: Dep[] | null = found.some((d) => d === null) ? null : found.flat().filter((d): d is Dep => d !== null);
      if (!deps) failed++;
      await db.update(items).set({ deps, depsVersion: r.version, depsCheckedAt: new Date() }).where(eq(items.name, r.name));
    }
  }));
  const [{ remaining }] = await db.select({ remaining: sql<number>`count(*)::int` }).from(items).where(due);
  return { resolved: rows.length, failed, remaining };
}

// One batch: the most popular MCP servers whose current version was not checked yet. Call until `remaining` is 0.
// `only`: just this server, right after its maker adds it.
export async function refreshCodeSignals(db: Db, limit = 300, only?: string) {
  const due = and(eq(items.type, "mcp"), only ? eq(items.name, only) : undefined, isNull(items.hiddenAt), sql`not ${items.kinds} <@ array['remote']::text[]`,
    or(isNull(items.codeCheckedVersion), ne(items.codeCheckedVersion, items.version)));
  const rows = await db.select({ name: items.name, version: items.version, serverJson: items.serverJson }).from(items).where(due).orderBy(desc(items.popularity)).limit(limit);
  const pkgs = rows.map((r) => (r.serverJson?.packages ?? []).filter((p) => p.registryType === "npm" || p.registryType === "pypi"));
  const queries = osvQueries(rows);
  const vulns = await osvBatch(queries.map((x) => x.q));
  const fixed = await fixedReleases(queries.map((x) => x.q), vulns);
  const levels = await osvLevels(vulns);
  const ks = byRow(queries);
  const { savedReading } = await import("./reading.ts"); // here, not at the top: node's test runner can't follow its "@/db"
  let flagged = 0;
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < rows.length) {
      const n = i++;
      const out: Signal[] = vulnSignals(queries, vulns, levels, fixed, ks.get(n) ?? []);
      // codeRead: some package's own code was actually read. Docker, nuget, cargo and failed downloads leave it false.
      let read = false;
      const take = (s: Signal[] | null) => void (s && ((read = true), out.push(...s)));
      for (const p of pkgs[n]) {
        const type = p.registryType === "npm" ? "npm" : "pypi";
        take(await packageSignals(type, p.identifier, p.version));
        // The deeper reading (lib/reading.ts) follows values across lines; it may have been here first.
        if (p.version) out.push(...((await savedReading(type, p.identifier, p.version, true))?.signals.filter((s) => !out.some((o) => o.ruleId === s.ruleId)) ?? []));
      }
      // Platform builds of one bundle hold the same code: the first is enough.
      const bundle = (rows[n].serverJson?.packages ?? []).find((p) => p.registryType === "mcpb");
      if (bundle) take(await mcpbCode(bundle.identifier, bundle.fileSha256));
      if (out.length) flagged++;
      await db.update(items).set({ codeSignals: out, codeCheckedVersion: rows[n].version, codeCheckedAt: new Date(), codeRead: read }).where(eq(items.name, rows[n].name));
    }
  }));
  await mergeCodeSignals(db, rows.map((r) => r.name));
  const [{ remaining }] = await db.select({ remaining: sql<number>`count(*)::int` }).from(items).where(due);
  return { processed: rows.length, flagged, remaining };
}

// The tools of the most popular remote servers, each asked again a week later. Call until `remaining` is 0.
// shortcut: the top 3,000 only, about 10 MB in a database with a 500 MB limit; raise it when there is room.
export async function refreshTools(db: Db, limit = 300) {
  const top = db.select({ name: items.name, serverJson: items.serverJson, popularity: items.popularity, hasList: sql<boolean>`coalesce(${items.tools} ? 'list', false)`.as("has_list"), toolsCheckedAt: items.toolsCheckedAt }).from(items)
    .where(and(eq(items.type, "mcp"), eq(items.status, "active"), items.listed, isNull(items.hiddenAt), sql`${items.kinds} && array['remote']::text[]`))
    .orderBy(desc(items.popularity), items.name).limit(3000).as("top");
  const due = sql`(${top.toolsCheckedAt} is null or ${top.toolsCheckedAt} < now() - interval '7 days')`;
  const rows = await db.select().from(top).where(due).orderBy(desc(top.popularity)).limit(limit);
  const out = { read: 0, login: 0, failed: 0, flagged: 0 };
  const changed: string[] = [];
  // One request at a time per host: some makers run hundreds of servers on one.
  const hosts = [...Map.groupBy(rows, (r) => new URL(openRemote(r.serverJson) ?? "https://none").hostname).values()];
  await Promise.all(Array.from({ length: 10 }, async () => {
    for (let mine = hosts.shift(); mine; mine = hosts.shift())
      for (const r of mine) {
        const url = openRemote(r.serverJson);
        const a = url ? await fetchTools(url) : ({ tools: null, why: "login" } as const);
        out[a.tools ? "read" : a.why]++;
        if (a.tools?.signals.length) out.flagged++;
        // No answer today: the list read before stays.
        const keep = !a.tools && a.why === "failed" && r.hasList;
        await db.update(items).set({ toolsCheckedAt: new Date(), ...(!keep && { tools: a.tools ?? { why: a.why } }) }).where(eq(items.name, r.name));
        if (!keep && (a.tools || r.hasList)) changed.push(r.name);
      }
  }));
  if (changed.length) await mergeCodeSignals(db, changed);
  const [{ remaining }] = await db.select({ remaining: sql<number>`count(*)::int` }).from(top).where(due);
  return { ...out, remaining };
}

// signals = registry metadata + code checks of the same version + what its tool descriptions say. Sync rewrites signals from metadata alone, so it calls
// this afterwards; a new version drops the old code signals until the next code run checks it.
export async function mergeCodeSignals(db: Db, ids?: string[]) {
  const rows = await db.select({ name: items.name, serverJson: items.serverJson, version: items.version, codeSignals: items.codeSignals, codeCheckedVersion: items.codeCheckedVersion, toolSignals: sql<Signal[] | null>`${items.tools}->'signals'` })
    .from(items).where(and(eq(items.type, "mcp"), ids ? inArray(items.name, ids) : or(
      sql`jsonb_array_length(coalesce(${items.codeSignals}, '[]'::jsonb)) > 0 and not ${items.signals} @> ${items.codeSignals}`,
      sql`jsonb_array_length(coalesce(${items.tools}->'signals', '[]'::jsonb)) > 0 and not ${items.signals} @> (${items.tools}->'signals')`)));
  const writes = rows.flatMap((r) => (r.serverJson ? [{ name: r.name, signals: [...scanMetadata(r.serverJson as ServerJson), ...liveCodeSignals(r), ...((openRemote(r.serverJson) && r.toolSignals) || [])] }] : []));
  await writeSignals(db, "signals", writes);
}

// Many rows in one statement per 500: a row-by-row update of nine thousand servers wore down the database's disk budget.
export async function writeSignals(db: Db, column: "signals" | "code_signals", rows: { name: string; signals: Signal[] }[]) {
  for (let i = 0; i < rows.length; i += 500) {
    const part = JSON.stringify(rows.slice(i, i + 500).map((r) => ({ name: r.name, signals: r.signals, ...signalSummary(r.signals) })));
    const set = column === "signals" ? sql`signals = v.signals, signal_count = v.${sql.raw("\"signalCount\"")}, signal_level = v.${sql.raw("\"signalLevel\"")}` : sql`code_signals = v.signals`;
    await db.execute(sql`update items set ${set} from jsonb_to_recordset(${part}::jsonb) as v(name text, signals jsonb, "signalCount" int, "signalLevel" text) where items.name = v.name`);
  }
}
