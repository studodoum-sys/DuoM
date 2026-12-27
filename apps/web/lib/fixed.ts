// Servers whose maker fixed a security problem lately, for /fixed: from the advisories makers publish on their own GitHub
// repository (lib/maker-advisories.ts). The job there saves them with the day DuoM first saw each one and the day OSV had it.
import { z } from "zod";
import { type MakerAdvisory, order } from "./maker-advisories.ts";

export const FIXED_FILE = "fixed-servers.json";
const DAY = 86_400_000;
const KEEP = 90 * DAY;
export const WEEK = 7 * DAY;
export const MONTH = 30 * DAY;

// osv: the day GitHub reviewed it, which is how it gets there: DuoM was first when that day comes after `seen`. "": there,
// without that day; null: not there; left out: OSV has not answered yet.
// fixed: every version its maker names, "1.9.9, 2.0.3" for an advisory with a fix for each line of versions.
const Fixed = z.object({ id: z.string(), key: z.string(), repo: z.string(), severity: z.string().nullable(), published: z.string(), fixed: z.string().nullable(), seen: z.string(), osv: z.string().nullish() });
export type Fixed = z.infer<typeof Fixed>;
// to: the version DuoM recommends of each package (lib/pin-choice.ts), without the `failed` ones; names: the package's most
// popular server.
export const FixedFile = z.object({ at: z.string(), failed: z.number().default(0), list: z.array(Fixed), to: z.record(z.string(), z.string()), names: z.record(z.string(), z.string()) });
export type FixedFile = z.infer<typeof FixedFile>;

// found: the advisories known now; `read`: the repositories read in this run, where one that is gone was taken back.
// osv: what OSV answered about each id, as in Fixed; an id without an answer is not in it.
export function record(before: Fixed[], { found, osv, read, now }: { found: MakerAdvisory[]; osv: Map<string, string | null>; read: Set<string>; now: number }): Fixed[] {
  const of = (a: { id: string; key: string }) => `${a.id} ${a.key}`;
  const known = new Map(before.map((a) => [of(a), a]));
  const next = new Map(before.filter((a) => !read.has(a.repo)).map((a) => [of(a), a]));
  for (const [k, all] of Map.groupBy(found, of)) {
    const [a] = all, old = known.get(k);
    const fixed = all.some((x) => !x.fixed) ? null : [...new Set(all.map((x) => x.fixed))].join(", ");
    next.set(k, { id: a.id, key: a.key, repo: a.repo, severity: a.severity, published: a.published, fixed, seen: old?.seen ?? new Date(now).toISOString(), osv: old?.osv || (osv.has(a.id) ? osv.get(a.id) : old?.osv) });
  }
  return [...next.values()].filter((a) => now - Date.parse(a.published) < KEEP);
}

// Makers type the fixed version by hand: "1.2.3", ">= 1.2.3", "> 1.2.2", "1.2.3, 2.0.1". A test version is not the fix yet.
export function hasFix(version: string, fixed: string | null): boolean {
  return (fixed ?? "").split(",").every((f) => {
    const [, sign, named] = /^\s*(>=|>|=)?\s*(\S+)\s*$/.exec(f) ?? [];
    const o = named ? order(version, named) : null;
    return o !== null && (o > 0 || (o === 0 && sign !== ">" && !version.includes("-")));
  });
}

export type FixedRow = { key: string; name: string; pkg: string; to: string; severity: "high" | "medium" | "low" | null; n: number; at: string; url: string; notInOsv: boolean };
const LEVELS = ["critical", "high", "medium", "low"];

// popularity: of the servers that are listed now. week: fixed in the last seven days; before: the rest of 30 days.
export function fixedRows(file: FixedFile, popularity: Map<string, number>, now: number): { week: FixedRow[]; before: FixedRow[] } {
  const rows = (list: Fixed[]) =>
    [...new Set(list.map((a) => a.key))]
      .map((key): FixedRow => {
        const all = list.filter((a) => a.key === key);
        const worst = LEVELS.find((l) => all.some((a) => a.severity === l));
        const page = `https://github.com/${all[0].repo}/security/advisories`;
        return {
          key, name: file.names[key], pkg: key.slice(key.indexOf(":") + 1), to: file.to[key], n: all.length, notInOsv: all.some((a) => a.osv === null),
          severity: worst === "critical" || worst === "high" ? "high" : worst === "medium" || worst === "low" ? worst : null,
          at: all.map((a) => a.published).sort().at(-1) ?? "", url: all.length > 1 ? page : `${page}/${all[0].id}`,
        };
      })
      .sort((a, b) => (popularity.get(b.name) ?? 0) - (popularity.get(a.name) ?? 0));
  const age = (a: Fixed) => now - Date.parse(a.published);
  const shown = file.list.filter((a) => age(a) < MONTH && popularity.has(file.names[a.key] ?? "") && !!file.to[a.key] && hasFix(file.to[a.key], a.fixed));
  const week = rows(shown.filter((a) => age(a) < WEEK));
  const inWeek = new Set(week.map((r) => r.key));
  return { week, before: rows(shown.filter((a) => !inWeek.has(a.key))) };
}
