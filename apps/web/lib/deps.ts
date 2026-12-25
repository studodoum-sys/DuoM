import { z } from "zod";
import { registryDeps } from "./registry-deps.ts";
import type { Signal } from "./signals.ts";

// A server's direct dependencies as `npx` or `uvx` installs them today: each version range is resolved to the
// newest release it allows, so a range picks up fixes by itself and only a pin or a capped range keeps a vulnerable one.
export type Dep = { system: "npm" | "pypi"; name: string; version: string };
export const depKey = (d: Dep) => `${d.system}:${d.name}@${d.version}`;

const GRAPH = z.object({ nodes: z.array(z.object({ relation: z.string(), versionKey: z.object({ system: z.string(), name: z.string(), version: z.string() }) })) });

// deps.dev's :dependencies answer → the direct dependencies. null: not an answer (unknown package, error page).
export function directDeps(answer: unknown): Dep[] | null {
  const r = GRAPH.safeParse(answer);
  if (!r.success) return null;
  return r.data.nodes.flatMap((n) => {
    const system = n.versionKey.system.toLowerCase();
    return n.relation === "DIRECT" && (system === "npm" || system === "pypi") ? [{ system, name: n.versionKey.name, version: n.versionKey.version }] : [];
  });
}

// From npm or PyPI first: on 2026-12-25 deps.dev knew no release after 2026-12-13, so it had no list for 5,000 servers and an
// old one for the rest. It is asked for what cannot be read there (a Python package with only a source archive).
export async function resolveDeps(system: "npm" | "pypi", name: string, version: string): Promise<Dep[] | null> {
  const own = await registryDeps(system, name, version);
  if (own) return own;
  const url = `https://api.deps.dev/v3/systems/${system}/packages/${encodeURIComponent(name)}/versions/${encodeURIComponent(version)}:dependencies`;
  const j: unknown = await fetch(url, { headers: { "user-agent": "duom" }, signal: AbortSignal.timeout(20_000) })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  return directDeps(j);
}

export const DEP_MESSAGE = "A package this server depends on has known vulnerabilities in the version that installs today";
export const DEP_MAJOR_MESSAGE = "A package this server depends on has a known vulnerability that is fixed only in a newer major version";

const ECO = { npm: "npm", pypi: "PyPI" } as const;
const ADVISORY = z.object({ affected: z.array(z.object({ package: z.object({ name: z.string(), ecosystem: z.string() }).optional(), ranges: z.array(z.object({ events: z.array(z.object({ fixed: z.string().optional() })) })).optional() })).optional() });
const parts = (v: string) => v.split(/[-+]/)[0].split(".").map(Number);
const gt = (a: number[], b: number[]) => {
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
};
const sameName = (a: string, b: string) => a.toLowerCase().replace(/[_.]/g, "-") === b.toLowerCase().replace(/[_.]/g, "-");

// From an OSV advisory: true when every fix for this package is in a higher major than the installed one (zod 3 has one
// fixed only in zod 4). No fix, an odd version or an unreadable answer is false: those stay a real signal.
export function fixedOnlyInNewerMajor(advisory: unknown, d: Dep): boolean {
  const r = ADVISORY.safeParse(advisory);
  if (!r.success) return false;
  const have = parts(d.version);
  const fixes = (r.data.affected ?? [])
    .filter((a) => a.package && a.package.ecosystem === ECO[d.system] && sameName(a.package.name, d.name))
    .flatMap((a) => (a.ranges ?? []).flatMap((g) => g.events.flatMap((e) => (e.fixed ? [parts(e.fixed)] : []))));
  if (!fixes.length || [...have, ...fixes.flat()].some(Number.isNaN)) return false;
  return fixes.some((f) => f[0] > have[0]) && !fixes.some((f) => f[0] === have[0] && gt(f, have));
}

export type DepVuln = { id: string; majorOnly: boolean };

// A server's vulnerable dependencies as up to two signals. Low (high for a malware report) for ones a small update fixes
// or that have no fix; info, left out of the count, for ones fixed only in a newer major version, which a maker cannot take
// with a bump. DuoM cannot tell whether the server reaches the vulnerable code.
export function depSignals(deps: Dep[], vulns: Map<string, DepVuln[]>): Signal[] {
  const hit = deps.flatMap((d) => {
    const v = vulns.get(depKey(d)) ?? [];
    return v.length ? [{ d, v }] : [];
  });
  const rows = (majorOnly: boolean) => hit.flatMap(({ d, v }) => {
    const ids = v.filter((x) => x.majorOnly === majorOnly).map((x) => x.id);
    return ids.length ? [{ d, ids }] : [];
  });
  const line = (r: { d: Dep; ids: string[] }[]) => r.map(({ d, ids }) => `${d.name}@${d.version}: ${ids.slice(0, 3).join(", ")}${ids.length > 3 ? ` +${ids.length - 3}` : ""}`).join("; ");
  const real = rows(false);
  const major = rows(true);
  const malware = real.some(({ ids }) => ids.some((id) => id.startsWith("MAL-")));
  return [
    ...(real.length ? [{ ruleId: "code.dep-vuln", severity: malware ? "high" : "low", message: DEP_MESSAGE, evidence: line(real) } as const] : []),
    ...(major.length ? [{ ruleId: "code.dep-vuln-major", severity: "info", message: DEP_MAJOR_MESSAGE, evidence: line(major) } as const] : []),
  ];
}
