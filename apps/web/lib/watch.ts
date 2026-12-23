// Watch alerts (docs/superpowers/specs/2026-12-19-watch-alerts-design.md): the state of a watched server as one string,
// and what changed between the state last emailed and today's. Only a new advisory or a higher major version fires.

const major = (v: string | null | undefined) => {
  const n = Number.parseInt(String(v ?? "").replace(/^v/, ""), 10);
  return Number.isFinite(n) ? n : null;
};

export const parts = (key: string) => {
  const m = /^adv:([^|]*)\|major:(\d*)$/.exec(key);
  return { adv: m?.[1] ? m[1].split(",") : [], major: m?.[2] ? Number(m[2]) : 0 };
};

// signals: the item's code signals; installed: the version the registry installs; newest: the newest npm/PyPI release,
// null when the lookup failed (then the major from the previous key stands, so a failed lookup neither fires nor clears it).
// shortcut: a signal names at most 5 advisories ("+4" for the rest), so a new one past the fifth is not noticed; ask OSV here once more than a few servers have that many.
export function watchKey(signals: { ruleId: string; evidence: string }[] | null, installed: string | null, newest: string | null, previous?: string): string {
  const adv = (signals ?? [])
    .filter((s) => s.ruleId === "code.known-vuln")
    .flatMap((s) => (s.evidence.split(": ")[1] ?? "").replace(/ \+\d+$/, "").split(","))
    .map((id) => id.trim())
    .filter(Boolean);
  const [n, i] = [major(newest), major(installed)];
  const behind = newest === null ? (previous ? parts(previous).major || "" : "") : n !== null && i !== null && n > i ? n : "";
  return `adv:${[...new Set(adv)].sort().join(",")}|major:${behind}`;
}

export function changes(oldKey: string, newKey: string): { advisories: string[]; major: number | null } {
  const [o, n] = [parts(oldKey), parts(newKey)];
  return { advisories: n.adv.filter((id) => !o.adv.includes(id)), major: n.major > o.major ? n.major : null };
}

// One vulnerability can have several ids (GHSA and PYSEC), published days apart: only the first one is news.
export function distinct(ids: string[], known: string[], aliases: Map<string, string[]>): string[] {
  const seen = new Set(known.flatMap((id) => [id, ...(aliases.get(id) ?? [])]));
  return ids.filter((id) => {
    const all = [id, ...(aliases.get(id) ?? [])];
    const isNew = !all.some((x) => seen.has(x));
    all.forEach((x) => seen.add(x));
    return isNew;
  });
}

type Pkg = { registryType?: string; identifier?: string; version?: string };
export function installedPackage(serverJson: { packages?: Pkg[] } | null | undefined): { type: "npm" | "pypi"; id: string; version: string } | null {
  const p = serverJson?.packages?.find((x) => (x.registryType === "npm" || x.registryType === "pypi") && x.identifier && x.version);
  return p?.identifier && p.version && (p.registryType === "npm" || p.registryType === "pypi") ? { type: p.registryType, id: p.identifier, version: p.version } : null;
}
