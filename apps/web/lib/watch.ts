// Watch alerts (docs/superpowers/specs/2026-12-19-watch-alerts-design.md): the state of a watched server as one string,
// and what changed between the state last emailed and today's. A new advisory, a higher major version and a release that
// starts doing something new (lib/changes.ts news) fire.
import { VERSION } from "./versions.ts";

import { fmt } from "./i18n/config.ts";

const major = (v: string | null | undefined) => {
  const n = Number.parseInt(String(v ?? "").replace(/^v/, ""), 10);
  return Number.isFinite(n) ? n : null;
};

// seen: the release whose behavior the user knows, "" while it could not be looked up. told: the release the
// last email was about, when it was only about what that release does (the bell names it).
export const parts = (key: string) => {
  const m = /^adv:([^|]*)\|major:(\d*)(?:\|seen:([^|]*)\|told:([^|]*))?$/.exec(key);
  return { adv: m?.[1] ? m[1].split(",") : [], major: m?.[2] ? Number(m[2]) : 0, seen: m?.[3] ?? "", told: m?.[4] ?? "" };
};
export const keyOf = (s: ReturnType<typeof parts>) => `adv:${s.adv.join(",")}|major:${s.major || ""}|seen:${s.seen}|told:${s.told}`;

// The advisories named in an item's code signals: those of the version the registry installs.
// Older rows only have the short display string (5 at most). A fresh scan stores the full list when truncated.
export const advisoryIds = (signals: { ruleId: string; evidence: string; advisoryIds?: string[] }[] | null) =>
  (signals ?? [])
    .filter((s) => s.ruleId === "code.known-vuln")
    .flatMap((s) => s.advisoryIds ?? (s.evidence.split(": ")[1] ?? "").replace(/ \+\d+$/, "").split(","))
    .map((id) => id.trim())
    .filter(Boolean);

// adv: the advisories of the watched version, null when OSV did not answer; newest: the newest npm/PyPI release, null
// when the lookup failed. What failed stands as it was in the previous key, so it neither fires nor clears.
export function watchKey(adv: string[] | null, installed: string, newest: string | null, previous = ""): string {
  const was = parts(previous);
  const [n, i] = [major(newest), major(installed)];
  const behind = newest === null ? was.major : n !== null && i !== null && n > i ? n : 0;
  return keyOf({ adv: [...new Set(adv ?? was.adv)].sort(), major: behind, seen: was.seen || (newest ?? ""), told: "" });
}

// One server as a page names it: "name" (its own page), "name@" (a config that pins no version) or
// "name@npm:package@1.2.3" (pinned there). pin undefined: nothing said about a version, so a stored one stays.
export function parsePick(text: string): { name: string; pin?: { key: string; version: string } | null } | null {
  const m = /^([^@\s]+)(@(?:(.+)@([^@]+))?)?$/.exec(text);
  if (!m) return null;
  if (!m[2]) return { name: m[1] };
  return { name: m[1], pin: m[3] && VERSION.test(m[4]) ? { key: m[3], version: m[4] } : null };
}
// The pinned version, when it is of the package that is watched. PyPI reads a-b, a_b and A.b as one name, npm does not.
export function pinnedVersion(pin: { key: string; version: string } | null | undefined, pkg: { type: string; id: string }) {
  const name = (s: string) => (pkg.type === "pypi" ? s.toLowerCase().replace(/[-_.]+/g, "-") : s);
  return pin && name(pin.key) === name(`${pkg.type}:${pkg.id}`) ? pin.version : null;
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

// Makers write the titles, so one can be long or have line breaks.
export function shortTitle(title: string) {
  const s = title.replace(/\s+/g, " ").trim();
  return s.length > 60 ? `${s.slice(0, 59)}…` : s;
}

// The servers someone was about to watch when sign-in interrupted them: `next` is an address app/watch-button.tsx wrote.
export function watchFrom(next: string): string[] {
  const { pathname, searchParams } = new URL(next, "https://duom.invalid");
  const names = searchParams.get("watch");
  if (pathname === "/check" || pathname === "/fixed") return names?.split(",").flatMap((pick) => parsePick(pick)?.name ?? []) ?? [];
  const server = /^\/servers\/(.+)$/.exec(pathname)?.[1];
  return server && names === "1" ? [server] : [];
}

// After this many days without an email, one says that nothing new came up, so silence is not taken for a broken alert.
// Starting to watch counts as hearing from DuoM, as does any email. The privacy policy announces these emails for QUIET_FROM.
export const QUIET_DAYS = 30;
const QUIET_FROM = Date.parse("2027-01-25T00:00:00+09:00");
export function quietDue(rows: { createdAt: Date; sentAt: Date | null }[], mailedAt: Date | null, now = Date.now()): boolean {
  const last = Math.max(mailedAt?.getTime() ?? 0, ...rows.flatMap((r) => [r.createdAt.getTime(), r.sentAt?.getTime() ?? 0]));
  return now >= QUIET_FROM && now - last >= QUIET_DAYS * 864e5;
}

// The subject names the server (the first one of several), so it says something in a full inbox.
export function watchSubject(t: { subject: string; subjectAdvisory: string; subjectMajor: string; subjectNews: string }, changed: { title: string; advisories: string[]; major: number | null; news?: { to: string } | null }[]) {
  const [c] = changed;
  return fmt(changed.length > 1 ? t.subject : c.advisories.length ? t.subjectAdvisory : c.major !== null ? t.subjectMajor : t.subjectNews, { title: shortTitle(c.title), more: changed.length - 1, major: c.major ?? "", v: c.news?.to ?? "", n: changed.length });
}

type Pkg = { registryType?: string; identifier?: string; version?: string };
export function installedPackage(serverJson: { packages?: Pkg[] } | null | undefined): { type: "npm" | "pypi"; id: string; version: string } | null {
  const p = serverJson?.packages?.find((x) => (x.registryType === "npm" || x.registryType === "pypi") && x.identifier && x.version);
  return p?.identifier && p.version && (p.registryType === "npm" || p.registryType === "pypi") ? { type: p.registryType, id: p.identifier, version: p.version } : null;
}
