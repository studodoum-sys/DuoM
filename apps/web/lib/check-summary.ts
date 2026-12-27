import type { Checked } from "./check-config.ts";
import { fmt } from "./i18n/config.ts";
import type { Dict } from "./i18n/en.ts";
import { isMalware, type Shown } from "./malware.ts";

export type Row = { checked: Checked["checked"]; basis?: { version: string }; signals: Pick<Shown, "severity" | "message">[] };

// The numbers over a report: high, caution and low always, notes only when there are some. Together they are every signal shown.
export function tally(signals: Pick<Shown, "severity">[]): [Shown["severity"], number][] {
  const count = (level: Shown["severity"]): [Shown["severity"], number] => [level, signals.filter((s) => s.severity === level).length];
  const notes = count("info");
  return [count("high"), count("medium"), count("low"), ...(notes[1] ? [notes] : [])];
}

// The words over a report. A signal comes first, however much was checked. Without one, only what was fully checked counts as
// good, and `rest` says what was not. share: what a shared result says, null when nothing was checked.
// /malware asks about one version, so a server DuoM doesn't list counts there too once its version was asked about.
export function summary(rows: Row[], { check: c, malware: m }: Pick<Dict, "check" | "malware">, malware = false): { title: string; rest: string; share: string | null } {
  const count = (is: (r: Row) => boolean) => rows.filter(is).length;
  const has = (severity: Shown["severity"]) => (r: Row) => r.signals.some((s) => s.severity === severity);
  const isBad = malware ? (r: Row) => isMalware(r.signals) : has("high");
  const isFull = (r: Row) => r.checked === "full" || (malware && !!r.basis);

  const n = rows.length;
  const bad = count(isBad);
  const caution = malware ? 0 : count(has("medium"));
  const full = count(isFull);
  const part = malware ? 0 : count((r) => r.checked === "part");
  const none = n - full - part;
  // Of one server its row says it.
  const rest = n === 1 ? "" : fmt(part && none ? c.restBoth : part ? c.restPart : none ? c.restNone : "", { part, none });

  if (bad) {
    const looked = count((r) => isFull(r) || isBad(r) || (!malware && r.checked === "part"));
    return { title: fmt(malware ? m.found : c.foundHigh, { n, bad, high: bad }), rest, share: fmt(malware ? m.shareFound : c.shareHigh, { n: looked, bad, high: bad }) };
  }
  const share = full ? fmt(malware ? m.shareClean : c.shareNone, { n: full }) : null;
  if (caution) return { title: fmt(c.foundCaution, { n, caution }), rest, share };
  if (full) return { title: fmt(malware ? m.clean : c.foundNone, { n: full }), rest, share };
  if (part) return { title: fmt(c.onlyPart, { n: part }), rest: none ? fmt(c.restNone, { none }) : "", share };
  return { title: fmt(c.noneChecked, { n }), rest: "", share };
}
