// A version's direct dependencies read from npm or PyPI itself. Each range becomes the release `npx` or `uvx` would take
// today. Counted the way deps.dev does, so both lists mean the same: optional ones in, peers and extras out, on Linux.
// shortcut: each dependency is resolved alone; a Python one that another dependency holds back is taken too new (6 of 1,869).
import semver from "semver";
import { z } from "zod";
import type { Dep } from "./deps.ts";

// "gone": the registry says there is no such package. null: no answer.
const get = async (url: string, accept = "application/json"): Promise<unknown> => {
  const r = await fetch(url, { headers: { "user-agent": "duom", accept }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
  return r?.ok ? r.json().catch(() => null) : r?.status === 404 ? "gone" : null;
};
const npmUrl = (id: string) => `https://registry.npmjs.org/${id.replace("/", "%2F")}`;

export type NpmPackage = { tags: Record<string, string>; live: string[]; withdrawn: string[] };
const Packument = z.object({ "dist-tags": z.record(z.string(), z.string()), versions: z.record(z.string(), z.object({ deprecated: z.unknown().optional() })) })
  .transform((p): NpmPackage => ({ tags: p["dist-tags"], live: Object.keys(p.versions).filter((v) => !p.versions[v].deprecated), withdrawn: Object.keys(p.versions).filter((v) => p.versions[v].deprecated) }));

// npm's own choice: a tag, else "latest" when the range allows it, else the highest one, a deprecated one only when nothing else fits.
export function pickNpm(range: string, p: NpmPackage): string | null {
  const tagged = Object.hasOwn(p.tags, range.trim() || "latest") ? p.tags[range.trim() || "latest"] : null;
  if (tagged) return tagged;
  if (semver.validRange(range) === null) return null; // a git address, a file, a private workspace
  const { latest } = p.tags;
  if (latest && p.live.includes(latest) && semver.satisfies(latest, range)) return latest;
  return semver.maxSatisfying(p.live, range) ?? semver.maxSatisfying(p.withdrawn, range);
}

// PEP 440 versions as numbers in order: epoch, release (six parts), stage (dev, a, b, rc, final), its number, post, dev.
const PEP = /^v?(?:(\d+)!)?(\d+(?:\.\d+)*)(?:[-_.]?(a|b|c|rc|alpha|beta|pre|preview)[-_.]?(\d*))?(?:[-_.]?(?:post|rev|r)[-_.]?(\d*)|-(\d+))?(?:[-_.]?(dev)[-_.]?(\d*))?(?:\+[\w.]+)?$/i;
const STAGE: Record<string, number> = { a: 1, alpha: 1, b: 2, beta: 2, c: 3, rc: 3, pre: 3, preview: 3 };
function pep(v: string): number[] | null {
  const m = PEP.exec(v.trim());
  if (!m) return null;
  const release = m[2].split(".").map(Number);
  const post = m[5] ?? m[6];
  const stage = m[3] ? STAGE[m[3].toLowerCase()] : m[7] && post === undefined ? 0 : 4;
  return [Number(m[1] ?? 0), ...Array.from({ length: 6 }, (_, i) => release[i] ?? 0), stage, Number(m[4] || 0), post === undefined ? -1 : Number(post || 0), m[7] ? Number(m[8] || 0) : Infinity];
}
const order = (a: number[], b: number[]) => {
  const i = a.findIndex((x, k) => x !== b[k]);
  return i < 0 ? 0 : a[i] - b[i];
};
const isPre = (v: number[]) => v[7] < 4 || v[10] !== Infinity;

// Does a version fit ">=1.2,<2"? null: a specifier that cannot be read.
export function fits(version: string, spec: string): boolean | null {
  const v = pep(version);
  if (!v) return null;
  for (const one of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = /^(~=|===?|!=|<=|>=|<|>)\s*(\S+)$/.exec(one);
    if (!m) return null;
    const [, op, raw] = m;
    const n = raw.replace(/\.\*$/, "");
    const w = pep(n);
    if (!w) return null;
    const size = n.replace(/^v?(\d+!)?/, "").match(/^\d+(\.\d+)*/)?.[0].split(".").length ?? 0;
    const starts = (k: number) => v.slice(0, 1 + k).every((x, i) => x === w[i]);
    const c = order(v, w);
    const ok = op === "~=" ? c >= 0 && starts(size - 1) : op === "==" || op === "===" ? (n === raw ? c === 0 : starts(size)) : op === "!=" ? (n === raw ? c !== 0 : !starts(size)) : op === "<=" ? c <= 0 : op === ">=" ? c >= 0 : op === "<" ? c < 0 : c > 0;
    if (!ok) return false;
  }
  return true;
}

// shortcut: one Python for everyone. A newer one would pick years-old releases of packages that do not support it yet; raise it with the packages.
const PYTHON = "3.12.9";
export type PyRelease = { version: string; python: string | null };
// The highest release that fits and runs on this Python; a pre-release only when it is asked for or there is nothing else.
export function pickPypi(spec: string, releases: PyRelease[]): string | null {
  const known = releases.flatMap((r) => {
    const key = pep(r.version);
    return key && (!r.python || fits(PYTHON, r.python) !== false) ? [{ version: r.version, key }] : [];
  });
  const stable = known.filter((r) => !isPre(r.key));
  const asked = spec.split(",").some((s) => { const w = pep(s.replace(/^[\s~=!<>]+/, "").replace(/\.\*\s*$/, "")); return w && isPre(w); });
  const fitting = (asked || !stable.length ? known : stable).filter((r) => fits(r.version, spec));
  return fitting.sort((a, b) => order(b.key, a.key))[0]?.version ?? null;
}

const ENV: Record<string, string> = { python_version: PYTHON.replace(/\.\d+$/, ""), python_full_version: PYTHON, sys_platform: "linux", platform_system: "Linux", os_name: "posix", platform_machine: "x86_64", implementation_name: "cpython", platform_python_implementation: "CPython", extra: "" };
// An environment marker (PEP 508) on this machine: python_version < "3.11" and (os_name == "nt" or extra == "x").
export function applies(marker: string): boolean {
  const t = marker.match(/\(|\)|"[^"]*"|'[^']*'|[<>=!~]+|[\w.]+/g) ?? [];
  let i = 0;
  const value = () => { const x = t[i++] ?? ""; return /^["']/.test(x) ? { text: x.slice(1, -1), python: false } : { text: ENV[x] ?? "", python: x.startsWith("python_") }; };
  const atom = (): boolean => {
    if (t[i] === "(") { i++; const r = any(); i++; return r; }
    const a = value();
    const not = t[i] === "not" && !!i++;
    const op = t[i++];
    const b = value();
    if (op === "in") return b.text.split(/[\s,]+/).includes(a.text) !== not;
    if (a.python) return fits(a.text, `${op}${b.text}`) !== false;
    return op === "!=" ? a.text !== b.text : a.text === b.text;
  };
  const all = () => { let r = atom(); while (t[i] === "and") { i++; r = atom() && r; } return r; };
  const any = () => { let r = all(); while (t[i] === "or") { i++; r = all() || r; } return r; };
  return any();
}

// requires_dist lines as name → ranges, without extras, other systems' ones and direct addresses.
export function pyRequires(lines: string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of lines) {
    const [req, marker] = [line.split(";")[0], line.split(";").slice(1).join(";")];
    const m = /^\s*([A-Za-z0-9][\w.-]*)\s*(?:\[[^\]]*\])?\s*\(?([^()@]*)\)?\s*$/.exec(req);
    if (!m || (marker.trim() && !applies(marker))) continue;
    const name = m[1].toLowerCase().replace(/[-_.]+/g, "-");
    out.set(name, [out.get(name), m[2].trim()].filter(Boolean).join(","));
  }
  return out;
}

const Releases = z.object({ releases: z.record(z.string(), z.array(z.object({ yanked: z.boolean().nullish(), requires_python: z.string().nullish() }))) })
  .transform((p): PyRelease[] => Object.entries(p.releases).flatMap(([version, files]) => { const f = files.find((x) => !x.yanked); return f ? [{ version, python: f.requires_python ?? null }] : []; }));
// Each package's list is asked once per run: thousands of servers share a few hundred of them.
const lists = new Map<string, Promise<((range: string) => string | null) | "gone" | null>>();
const picker = (system: Dep["system"], name: string) => {
  const key = `${system}:${name}`;
  const known = lists.get(key);
  if (known) return known;
  const asked = (async () => {
    const j = await get(system === "npm" ? npmUrl(name) : `https://pypi.org/pypi/${encodeURIComponent(name)}/json`, system === "npm" ? "application/vnd.npm.install-v1+json" : undefined);
    if (j === "gone") return "gone";
    if (system === "npm") { const p = Packument.safeParse(j).data; return p ? (range: string) => pickNpm(range, p) : null; }
    const p = Releases.safeParse(j).data;
    return p ? (range: string) => pickPypi(range, p) : null;
  })();
  lists.set(key, asked);
  return asked;
};

const Ranges = z.record(z.string(), z.string()).nullish();
const Manifest = z.object({ dependencies: Ranges, optionalDependencies: Ranges });
const PyVersion = z.object({ info: z.object({ requires_dist: z.array(z.string()).nullish() }), urls: z.array(z.object({ packagetype: z.string() })) });

async function wants(system: Dep["system"], name: string, version: string): Promise<{ name: string; range: string }[] | null> {
  if (system === "npm") {
    const m = Manifest.safeParse(await get(`${npmUrl(name)}/${encodeURIComponent(version)}`)).data;
    // "x": "npm:real@1.2" installs `real`.
    return m ? Object.entries({ ...m.dependencies, ...m.optionalDependencies }).map(([n, range]) => { const a = /^npm:(@?[^@]+)(?:@(.*))?$/.exec(range); return a ? { name: a[1], range: a[2] ?? "" } : { name: n, range }; }) : null;
  }
  const p = PyVersion.safeParse(await get(`https://pypi.org/pypi/${encodeURIComponent(name)}/${encodeURIComponent(version)}/json`)).data;
  // PyPI lists the requirements of a wheel; a source archive alone may leave them out, which is not "none".
  if (!p || (!p.info.requires_dist && !p.urls.some((u) => u.packagetype === "bdist_wheel"))) return null;
  return [...pyRequires(p.info.requires_dist ?? [])].map(([n, range]) => ({ name: n, range }));
}

// null: the version or one of its dependencies was not answered, so the list would not be whole.
export async function registryDeps(system: Dep["system"], name: string, version: string): Promise<Dep[] | null> {
  const list = await wants(system, name, version);
  if (!list) return null;
  const found = await Promise.all(list.map(async (d) => {
    const pick = await picker(system, d.name);
    if (!pick) return null;
    const v = pick === "gone" ? null : pick(d.range);
    return v ? [{ system, name: d.name, version: v }] : []; // nothing that fits: the install fails there too
  }));
  return found.some((d) => d === null) ? null : found.flatMap((d) => d ?? []);
}
