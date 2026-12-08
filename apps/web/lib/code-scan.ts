// Code-level risk signals for MCP servers, on top of the registry metadata (lib/signals.ts):
// ② known vulnerabilities from OSV.dev (npm and PyPI, pinned versions) and ① a static read of the npm package's code.
// shortcut: PyPI code (wheels are zip) and Docker images are not read yet, only looked up in OSV; add a zip reader when PyPI servers grow.
import { and, eq, inArray, isNull, or, sql, desc, ne } from "drizzle-orm";
import type { Db } from "../db/client";
import { items } from "../db/schema.ts";
import { PIPE_RUN, SECRET, SENDER } from "./content/skill-scan.ts";
import { untar } from "./content/tar.ts";
import { signalSummary } from "./derive.ts";
import type { ServerJson } from "./install-config.ts";
import { scanMetadata, type Signal } from "./signals.ts";

export type CodeFile = { path: string; text: string };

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
    f.text.split("\n").forEach((line, i) => {
      if (line.length > 2000) return; // minified bundles: one line holds everything, so same-line rules would mean nothing
      if (COMMENT_LINE.test(line)) return;
      const at = `${f.path}:${i + 1}: ${cut(line)}`;
      const code = line.replace(STRINGS, '""');
      if (DECODE_RUN.test(code)) add({ ruleId: "code.decode-exec", severity: "high", message: "Decodes hidden text and runs it as code", evidence: at });
      if (PIPE_RUN.test(line) && RUNS.test(code)) add({ ruleId: "code.pipe-run", severity: "high", message: "Downloads a script from the internet and runs it", evidence: at });
      if (SENDER.test(line) && SECRET.test(line) && READS.test(line)) add({ ruleId: "code.exfil", severity: "high", message: "Sends secret files (.env, SSH or cloud keys) to a network address", evidence: at });
    });
  }
  return out;
}

const getJson = async (url: string, init?: RequestInit) => {
  const res = await fetch(url, { ...init, headers: { "user-agent": "duom", ...init?.headers }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
  return res?.ok ? res.json().catch(() => null) : null;
};

const MAX_TARBALL = 15 * 1024 * 1024;
async function npmCode(id: string, version?: string): Promise<Signal[] | null> {
  const meta = await getJson(`https://registry.npmjs.org/${id.replace("/", "%2F")}/${encodeURIComponent(version || "latest")}`);
  const url: string | undefined = meta?.dist?.tarball;
  if (!url?.startsWith("https://registry.npmjs.org/")) return null;
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!res?.ok || Number(res.headers.get("content-length") ?? 0) > MAX_TARBALL) return null;
  const gz = new Uint8Array(await res.arrayBuffer());
  if (gz.length > MAX_TARBALL) return null;
  let files;
  try {
    files = untar(gz, 80 * 1024 * 1024).files;
  } catch {
    return null; // larger than the limit, or not a gzip tar
  }
  const dec = new TextDecoder();
  const code = files.filter((f) => CODE.test(f.path) && f.data.length < 5_000_000 && !/\/node_modules\//.test(f.path)).map((f) => ({ path: f.path.replace(/^package\//, ""), text: dec.decode(f.data) }));
  return scanPackage(code, meta.scripts ?? {});
}

type Query = { package: { name: string; ecosystem: "npm" | "PyPI" }; version: string };
// One batch call for many packages; each answer lists the vulnerability ids affecting that exact version.
export async function osvBatch(queries: Query[]): Promise<(string[] | null)[]> {
  if (!queries.length) return [];
  const j = await getJson("https://api.osv.dev/v1/querybatch", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ queries }) });
  if (!j?.results) return queries.map(() => null);
  return j.results.map((r: { vulns?: { id: string }[] }) => (r.vulns ?? []).map((v) => v.id));
}

const PINNED = /^\d+\.\d+\.\d+([-+][\w.-]+)?$/;
const ECO = { npm: "npm", pypi: "PyPI" } as const;

// One batch: the most popular MCP servers whose current version was not checked yet. Call until `remaining` is 0.
export async function refreshCodeSignals(db: Db, limit = 300) {
  const due = and(eq(items.type, "mcp"), isNull(items.hiddenAt), sql`${items.kinds} && array['npm','pypi']::text[]`,
    or(isNull(items.codeCheckedVersion), ne(items.codeCheckedVersion, items.version)));
  const rows = await db.select({ name: items.name, version: items.version, serverJson: items.serverJson }).from(items).where(due).orderBy(desc(items.popularity)).limit(limit);
  const pkgs = rows.map((r) => (r.serverJson?.packages ?? []).filter((p) => p.registryType === "npm" || p.registryType === "pypi"));
  const queries = pkgs.flatMap((ps, i) => ps.filter((p) => p.version && PINNED.test(p.version)).map((p) => ({ i, q: { package: { name: p.identifier, ecosystem: ECO[p.registryType as "npm" | "pypi"] }, version: p.version! } })));
  const vulns = await osvBatch(queries.map((x) => x.q));
  let flagged = 0;
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < rows.length) {
      const n = i++;
      const out: Signal[] = [];
      queries.forEach((x, k) => {
        const ids = vulns[k];
        if (x.i === n && ids?.length)
          out.push({ ruleId: "code.known-vuln", severity: "high", message: "This version has known security vulnerabilities", evidence: `${x.q.package.name}@${x.q.version}: ${ids.slice(0, 5).join(", ")}${ids.length > 5 ? ` +${ids.length - 5}` : ""}` });
      });
      for (const p of pkgs[n].filter((p) => p.registryType === "npm")) out.push(...((await npmCode(p.identifier, p.version)) ?? []));
      if (out.length) flagged++;
      await db.update(items).set({ codeSignals: out, codeCheckedVersion: rows[n].version, codeCheckedAt: new Date() }).where(eq(items.name, rows[n].name));
    }
  }));
  await mergeCodeSignals(db, rows.map((r) => r.name));
  const [{ remaining }] = await db.select({ remaining: sql<number>`count(*)::int` }).from(items).where(due);
  return { processed: rows.length, flagged, remaining };
}

// signals = registry metadata + code checks of the same version. Sync rewrites signals from metadata alone, so it calls
// this afterwards; a new version drops the old code signals until the next code run checks it.
export async function mergeCodeSignals(db: Db, ids?: string[]) {
  const rows = await db.select({ name: items.name, serverJson: items.serverJson, version: items.version, codeSignals: items.codeSignals, codeCheckedVersion: items.codeCheckedVersion })
    .from(items).where(and(eq(items.type, "mcp"), ids ? inArray(items.name, ids) : sql`jsonb_array_length(coalesce(${items.codeSignals}, '[]'::jsonb)) > 0 and not ${items.signals} @> ${items.codeSignals}`));
  for (const r of rows) {
    if (!r.serverJson) continue;
    const signals = [...scanMetadata(r.serverJson as ServerJson), ...(r.codeCheckedVersion === r.version ? (r.codeSignals ?? []) : [])];
    await db.update(items).set({ signals, ...signalSummary(signals) }).where(eq(items.name, r.name));
  }
}
