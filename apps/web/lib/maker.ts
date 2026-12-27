import { distinct } from "./watch.ts";

export const NOTE_MAX = 500;
export const FIX_GRACE = 30 * 864e5; // how long a fix may wait before the note about it becomes a risk signal

// The registry only lets the GitHub account <login> publish under io.github.<login>/, so that account signing in here is
// the maker (lib/auth.ts marks the servers). GitHub logins are letters, digits and hyphens: anything else gets no prefix
// (and never reaches LIKE).
export function makerPrefix(login?: string | null) {
  return login && /^[a-z0-9-]{1,39}$/i.test(login) ? `io.github.${login.toLowerCase()}/` : null;
}

// The GitHub account whose sign-in marks this server's maker. An organization cannot sign in, so its name is shown, never promised.
export const makerLogin = (name: string) => /^io\.github\.([a-z0-9-]{1,39})\//i.exec(name)?.[1] ?? null;

// What code.newer-release says: the newest version, free of known vulnerabilities, and the day the first such one came out.
export function fixedIn(evidence: string) {
  const m = /^(?:since (\S+): )?(.+)@([^@]+)$/.exec(evidence);
  return m && { since: m[1] || null, pkg: m[2], version: m[3] };
}

// A server the registry lists at a version with known vulnerabilities while a fixed one has been out since that day, read
// from the two signals lib/code-scan.ts writes.
export type LateFix = { pkg: string; listed: string; ids: string[]; fixed: string; since: string };
export function lateFixes(signals: { ruleId: string; evidence: string; advisoryIds?: string[] }[] | null): LateFix[] {
  return (signals ?? []).flatMap((s) => {
    const m = s.ruleId === "code.newer-release" ? fixedIn(s.evidence) : null;
    if (!m?.since) return [];
    const { since, pkg, version: fixed } = m;
    const known = signals?.find((x) => x.ruleId === "code.known-vuln" && x.evidence.startsWith(`${pkg}@`));
    const [listed, ids] = known?.evidence.slice(pkg.length + 1).split(": ") ?? [];
    return listed && ids ? [{ pkg, listed, ids: known?.advisoryIds ?? ids.replace(/ \+\d+$/, "").split(", "), fixed, since }] : [];
  });
}

// user.fixMailed keeps one entry per vulnerability its maker was emailed about, for the version the registry listed then.
type Listed = { name: string; pkg: string; listed: string };
export const toldEntry = (f: Listed, id: string) => `${f.name} ${f.pkg}@${f.listed} ${id}`;
// The vulnerabilities reported since our last email about this version; empty when there was none yet, null: nothing to email.
// A newer release is no news: `fixed` is always the newest one, so that would be an email per release.
export async function untold(f: Listed & { ids: string[] }, told: string[], aliasesOf: (ids: string[]) => Promise<Map<string, string[]>>): Promise<string[] | null> {
  const start = toldEntry(f, "");
  const known = told.filter((t) => t.startsWith(start)).map((t) => t.slice(start.length));
  if (!known.length) return [];
  const ids = f.ids.filter((id) => !known.includes(id));
  const fresh = ids.length ? distinct(ids, known, await aliasesOf([...ids, ...known])) : [];
  return fresh.length ? fresh : null;
}

// The maker's answer to the risk signals: plain text, trimmed, at most NOTE_MAX characters; empty clears it, too long is undefined.
export function cleanNote(v: unknown) {
  const s = String(v ?? "").replace(/\r\n?/g, "\n").trim();
  return s.length > NOTE_MAX ? undefined : s || null;
}
