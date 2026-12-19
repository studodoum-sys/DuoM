import { z } from "zod";
import type { Signal } from "./signals.ts";

// A server's direct dependencies as `npx` or `uvx` installs them today: deps.dev resolves each version range to the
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

export async function resolveDeps(system: "npm" | "pypi", name: string, version: string): Promise<Dep[] | null> {
  const url = `https://api.deps.dev/v3/systems/${system}/packages/${encodeURIComponent(name)}/versions/${encodeURIComponent(version)}:dependencies`;
  const j: unknown = await fetch(url, { headers: { "user-agent": "duom" }, signal: AbortSignal.timeout(20_000) })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  return directDeps(j);
}

export const DEP_MESSAGE = "A package this server depends on has known vulnerabilities in the version that installs today";

// One low signal for all of a server's vulnerable dependencies: DuoM cannot tell whether the server reaches the vulnerable
// code, and most hits are advisories its maker cannot fix (zod 3 has one fixed only in zod 4). A malware report is high.
export function depSignal(deps: Dep[], vulns: Map<string, string[]>): Signal | null {
  const hit = deps.flatMap((d) => {
    const ids = vulns.get(depKey(d)) ?? [];
    return ids.length ? [{ d, ids }] : [];
  });
  if (!hit.length) return null;
  const evidence = hit.map(({ d, ids }) => `${d.name}@${d.version}: ${ids.slice(0, 3).join(", ")}${ids.length > 3 ? ` +${ids.length - 3}` : ""}`).join("; ");
  const malware = hit.some(({ ids }) => ids.some((id) => id.startsWith("MAL-")));
  return { ruleId: "code.dep-vuln", severity: malware ? "high" : "low", message: DEP_MESSAGE, evidence };
}
