// Which changes between two releases ring the bell in lib/release-watch.ts, and which releases to compare. No network here.
import { z } from "zod";
import type { Changes } from "./changes.ts";
import { PRE } from "./versions.ts";

export const Sign = z.object({ kind: z.enum(["signal", "install", "onLoad", "outside", "youngDep"]), text: z.string(), at: z.string().optional() });
export type Sign = z.infer<typeof Sign>;

// Left out on purpose: another publisher, a lost signature, a new address or a first command. Ordinary updates bring
// those too often, so they stay on the comparison page and ring no bell.
export function signsOf(x: Changes, young: string[]): Sign[] {
  return [
    ...x.signals.added.filter((s) => s.severity === "high" || s.severity === "medium").map((s): Sign => ({ kind: "signal", text: s.ruleId, at: s.evidence.slice(0, 160) })),
    ...x.install.map((text): Sign => ({ kind: "install", text })),
    ...x.onLoad.map((f): Sign => ({ kind: "onLoad", text: f.value, at: f.at[0] })),
    ...x.outside.map((text): Sign => ({ kind: "outside", text: text.slice(0, 160) })),
    ...young.map((text): Sign => ({ kind: "youngDep", text })),
  ];
}

const numbers = (v: string) => v.split(/[^\d]+/).filter(Boolean).map(Number);
export function olderFirst(a: string, b: string) {
  const [x, y] = [numbers(a), numbers(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}

// latest: what runs when no version is written. withdrawn: its maker marked it as no longer to be used (deprecated, yanked).
export type Release = { version: string; at: number; latest?: boolean; withdrawn?: boolean };
// The releases since then, each with the one below it: 1.9.1 is compared with 1.9.0 even when 2.0.0 is out already.
export function stepsSince(all: Release[], since: number, most = 5) {
  const plain = all.filter((r) => !PRE.test(r.version) && Number.isFinite(r.at)).sort((a, b) => olderFirst(a.version, b.version));
  return plain.flatMap((r, i) => (r.at > since && i > 0 ? [{ from: plain[i - 1].version, to: r.version, at: r.at }] : [])).sort((a, b) => b.at - a.at).slice(0, most);
}

// A maker often splits their own package: acme brings acme-core on the same day.
export const ownPart = (id: string, dep: string) => {
  const word = (s: string) => s.replace(/^@/, "").split(/[/_.-]/)[0].toLowerCase();
  return word(id).length > 3 && word(id) === word(dep);
};
