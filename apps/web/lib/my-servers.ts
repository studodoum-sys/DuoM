// "My servers" (/account/servers): the servers someone watches, those they have to do something about first.
import { fixedIn } from "./maker.ts";
import { isMalware } from "./malware.ts";
import { mainIds } from "./pin-choice.ts";
import { olderFirst } from "./release-signs.ts";
import { installedPackage, parts, shortTitle } from "./watch.ts";

type Severity = "info" | "low" | "medium" | "high";
type Found = {
  title: string | null;
  icon: string | null;
  type: string;
  status: string;
  listed: boolean;
  signalLevel: string | null;
  codeSignals: { ruleId: string; severity: Severity; message: string; evidence: string; advisoryIds?: string[] }[] | null;
  serverJson: { packages?: { registryType?: string; identifier?: string; version?: string }[] } | null;
};
// from: the version with the problem; known: how many it has; to: the newest one without a known vulnerability, null while DuoM has found none;
// change: what to write in the config instead.
export type Problem = { malware: boolean; severity: Severity; pkg: { type: "npm" | "pypi"; id: string }; from: string; known: number; to: string | null; change: string | null };
// checked: false for a server that left the list or has no npm or PyPI package any more; nobody looks at it at night.
export type MyServer = { name: string; title: string; icon: string | null; high: boolean; checked: boolean; problem: Problem | null };

// version: pinned in the person's own config, null when none is; sentKey: what the last night knew about it (lib/watch.ts).
type Watched = { name: string; version: string | null; sentKey: string };

function problemOf(it: Found, { version: own, sentKey }: Watched): Problem | null {
  if (!own) return listedProblem(it);
  const pkg = installedPackage(it.serverJson);
  const { adv } = parts(sentKey);
  if (!pkg || !adv.length) return null;
  // The registry's version when that one is clean, else the fixed one. Only the ids are stored: without a severity it counts as high, as in lib/code-scan.ts.
  const listed = listedProblem(it, pkg.id);
  const to = listed ? listed.to : pkg.version;
  const up = to && olderFirst(own, to) < 0 ? to : null;
  return { malware: adv.some((id) => id.startsWith("MAL-")), severity: "high", pkg: { type: pkg.type, id: pkg.id }, from: own, known: mainIds(adv).length, to: up, change: up && `${pkg.id}${pkg.type === "pypi" ? "==" : "@"}${up}` };
}

// The worst one among its packages, or the one of the package `only`.
function listedProblem(it: Found, only?: string): Problem | null {
  const all = (it.serverJson?.packages ?? []).flatMap((p): Problem[] => {
    if ((p.registryType !== "npm" && p.registryType !== "pypi") || !p.identifier || !p.version || (only && p.identifier !== only)) return [];
    const at = `${p.identifier}@${p.version}: `; // a signal of an earlier version stays until the next night
    const known = it.codeSignals?.find((s) => s.ruleId === "code.known-vuln" && s.evidence.startsWith(at));
    if (!known) return [];
    const to = it.codeSignals?.map((s) => (s.ruleId === "code.newer-release" ? fixedIn(s.evidence) : null)).find((f) => f?.pkg === p.identifier)?.version ?? null;
    const ids = known.advisoryIds ?? known.evidence.slice(at.length).split(", ");
    return [{ malware: isMalware([known]), severity: known.severity, pkg: { type: p.registryType, id: p.identifier }, from: p.version, known: mainIds(ids).length, to, change: to && `${p.identifier}${p.registryType === "pypi" ? "==" : "@"}${to}` }];
  });
  return all.sort((a, b) => worst(a) - worst(b))[0] ?? null;
}

const RANK = { high: 1, medium: 2, low: 3, info: 4 };
const worst = (p: Problem) => (p.malware ? 0 : RANK[p.severity]);
const rank = ({ checked, problem }: MyServer) => (!checked ? 6 : problem ? worst(problem) : 5);

// list: in the order they were added.
export function myServers(list: Watched[], found: Map<string, Found>): MyServer[] {
  return list
    .map((w) => {
      const { name } = w;
      const it = found.get(name);
      const checked = it?.type === "mcp" && it.status === "active" && it.listed && !!installedPackage(it.serverJson);
      const title = shortTitle(it?.title ?? name.slice(name.lastIndexOf("/") + 1)).replace(/ MCP( Server)?$/, "");
      return { name, title, icon: it?.icon ?? null, high: it?.signalLevel === "high", checked, problem: it && checked ? problemOf(it, w) : null };
    })
    .sort((a, b) => rank(a) - rank(b));
}
