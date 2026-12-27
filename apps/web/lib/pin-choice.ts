// Which release of a package to pin: out for a week, and with no malware report or known vulnerability. No network here.
import { olderFirst, type Release } from "./release-signs.ts";
import { PRE } from "./versions.ts";

// 8 of the 9 packages in lib/malware.ts were reported within 3 days of the bad release, the ninth after 14 (2026-12-25). Of 298
// popular MCP packages 43% had a newest release younger than this.
export const WAIT = 7 * 86_400_000;

// at null: when it came out is not known.
export const tooNew = (at: number | null, now = Date.now()): boolean => at !== null && now - at < WAIT;

// An older release line may receive a patch after the default version was published.
export async function recentAt(version: string, newest: Pick<Release, "version"> & { at: number | null } | null, list: () => Promise<Release[] | null>, now = Date.now()): Promise<number | null> {
  const at = newest?.version === version && newest.at !== null ? newest.at : ((await list())?.find((r) => r.version === version)?.at ?? null);
  return tooNew(at, now) ? at : null;
}

// newest: the newest release is old enough. wait: it is not yet. fix: every old enough one after the last clean one has a
// known problem and a younger release is free of it. older: a later one has a known problem.
export type PinWhy = "newest" | "wait" | "fix" | "older";
// ids: the problem `why` speaks of. fix: what the week-old release has. older: what the newest one has.
// makerOnly: the ones of them that only the maker has published so far (lib/pins.ts adds it).
export type Pin = { version: string; at: number; newest: string; newestAt: number; why: PinWhy; ids?: string[]; makerOnly?: string[] };

// Malware first. Python's database (PYSEC) repeats what GitHub's (GHSA) has, so its ids count only on their own.
// shortcut: a problem only PYSEC has is left out next to a GHSA one; read each advisory's aliases if that ever hides something.
export function mainIds(ids: string[]): string[] {
  const main = [...ids.filter((id) => id.startsWith("MAL-")), ...ids.filter((id) => id.startsWith("GHSA-"))];
  return main.length ? main : ids;
}

// Highest version first: stable releases its maker still stands behind, up to the one that runs when no version is written.
export function pinnable(all: Release[]): Release[] {
  const latest = all.find((r) => r.latest)?.version;
  return all
    .filter((r) => !r.withdrawn && Number.isFinite(r.at) && (!PRE.test(r.version) || (!!latest && PRE.test(latest))) && (!latest || olderFirst(r.version, latest) <= 0))
    .sort((a, b) => olderFirst(b.version, a.version));
}

// Keep the OSV query bounded without hiding fresh patches outside the recommended versions.
export function releaseLists(all: Release[], now = Date.now()) {
  return { candidates: pinnable(all).slice(0, 60), recent: all.filter((r) => tooNew(r.at, now)) };
}

// releases: from pinnable(). known: the reports about each one, in the same order.
export function choosePin(releases: Release[], known: string[][], now = Date.now()): Pin | null {
  const head = releases.findIndex((r) => !tooNew(r.at, now));
  if (head < 0) return null;
  const clean = (i: number) => !known[i]?.length;
  const pin = (i: number, why: PinWhy, about?: string[]): Pin => ({ version: releases[i].version, at: releases[i].at, newest: releases[0].version, newestAt: releases[0].at, why, ...(about && { ids: mainIds(about) }) });
  if (clean(head)) return !head ? pin(head, "newest") : clean(0) ? pin(head, "wait") : pin(head, "older", known[0]);
  for (let i = head - 1; i >= 0; i--) if (clean(i)) return pin(i, "fix", known[head]); // the one closest to what was out before
  const older = releases.findIndex((r, i) => i > head && clean(i) && !tooNew(r.at, now));
  if (older >= 0) return pin(older, "older", known[0]);
  const patch = releases.findIndex((_, i) => i > head && clean(i)); // of an older line, only days old
  return patch < 0 ? null : pin(patch, "fix", known[head]);
}
