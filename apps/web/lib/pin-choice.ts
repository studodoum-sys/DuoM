// Which release of a package to pin: out for a week, and with no malware report or known vulnerability. No network here.
import { olderFirst, type Release } from "./release-signs.ts";
import { PRE } from "./versions.ts";

// 8 of the 9 packages in lib/malware.ts were reported within 3 days of the bad release, the ninth after 14 (2026-12-25). Of 298
// popular MCP packages 43% had a newest release younger than this.
export const WAIT = 7 * 86_400_000;

// newest: the newest release is old enough. wait: it is not yet. fix: every old enough one after the last clean one has a
// known problem and a younger release is free of it. older: a later one has a known problem.
export type PinWhy = "newest" | "wait" | "fix" | "older";
export type Pin = { version: string; at: number; newest: string; newestAt: number; why: PinWhy };

// Highest version first: stable releases its maker still stands behind, up to the one that runs when no version is written.
export function pinnable(all: Release[]): Release[] {
  const latest = all.find((r) => r.latest)?.version;
  return all
    .filter((r) => !r.withdrawn && Number.isFinite(r.at) && (!PRE.test(r.version) || (!!latest && PRE.test(latest))) && (!latest || olderFirst(r.version, latest) <= 0))
    .sort((a, b) => olderFirst(b.version, a.version));
}

// releases: from pinnable(). known: the reports about each one, in the same order.
export function choosePin(releases: Release[], known: string[][], now = Date.now()): Pin | null {
  const head = releases.findIndex((r) => now - r.at >= WAIT);
  if (head < 0) return null;
  const clean = (i: number) => !known[i]?.length;
  const pin = (i: number, why: PinWhy): Pin => ({ version: releases[i].version, at: releases[i].at, newest: releases[0].version, newestAt: releases[0].at, why });
  if (clean(head)) return pin(head, !head ? "newest" : clean(0) ? "wait" : "older");
  for (let i = head - 1; i >= 0; i--) if (clean(i)) return pin(i, "fix"); // the one closest to what was out before
  const older = releases.findIndex((_, i) => i > head && clean(i));
  return older < 0 ? null : pin(older, "older");
}
