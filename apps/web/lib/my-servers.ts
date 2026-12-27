// "My servers" (/account/servers): the servers someone watches, those they have to do something about first.
import { fixedIn } from "./maker.ts";
import { isMalware } from "./malware.ts";
import { installedPackage, shortTitle } from "./watch.ts";

type Severity = "info" | "low" | "medium" | "high";
type Found = {
  title: string | null;
  icon: string | null;
  type: string;
  status: string;
  listed: boolean;
  signalLevel: string | null;
  codeSignals: { ruleId: string; severity: Severity; message: string; evidence: string }[] | null;
  serverJson: { packages?: { registryType?: string; identifier?: string; version?: string }[] } | null;
};
// from: the version with the problem; to: the newest one without a known vulnerability, null while DuoM has found none;
// change: what to write in the config instead.
export type Problem = { malware: boolean; severity: Severity; from: string; to: string | null; change: string | null };
// checked: false for a server that left the list or has no npm or PyPI package any more; nobody looks at it at night.
export type MyServer = { name: string; title: string; icon: string | null; high: boolean; checked: boolean; problem: Problem | null };

function problemOf(it: Found): Problem | null {
  for (const p of it.serverJson?.packages ?? []) {
    if ((p.registryType !== "npm" && p.registryType !== "pypi") || !p.identifier || !p.version) continue;
    const at = `${p.identifier}@${p.version}: `; // a signal of an earlier version stays until the next night
    const known = it.codeSignals?.find((s) => s.ruleId === "code.known-vuln" && s.evidence.startsWith(at));
    if (!known) continue;
    const to = it.codeSignals?.map((s) => (s.ruleId === "code.newer-release" ? fixedIn(s.evidence) : null)).find((f) => f?.pkg === p.identifier)?.version ?? null;
    return { malware: isMalware([known]), severity: known.severity, from: p.version, to, change: to && `${p.identifier}${p.registryType === "pypi" ? "==" : "@"}${to}` };
  }
  return null;
}

const RANK = { high: 1, medium: 2, low: 3, info: 4 };
const rank = ({ checked, problem }: MyServer) => (!checked ? 6 : !problem ? 5 : problem.malware ? 0 : RANK[problem.severity]);

// names: in the order they were added.
export function myServers(names: string[], found: Map<string, Found>): MyServer[] {
  return names
    .map((name) => {
      const it = found.get(name);
      const checked = it?.type === "mcp" && it.status === "active" && it.listed && !!installedPackage(it.serverJson);
      const title = shortTitle(it?.title ?? name.slice(name.lastIndexOf("/") + 1)).replace(/ MCP( Server)?$/, "");
      return { name, title, icon: it?.icon ?? null, high: it?.signalLevel === "high", checked, problem: it && checked ? problemOf(it) : null };
    })
    .sort((a, b) => rank(a) - rank(b));
}
