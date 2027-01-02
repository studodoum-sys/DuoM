// A first look without any work: what DuoM read in the code of a server people know, said in up to three short lines (app/taste.tsx).
import { UNKNOWN } from "./abilities-shared.ts";
import { fmt } from "./i18n/config.ts";
import type { Dict } from "./i18n/index.ts";
import type { Reading } from "./reading.ts";

type Seen = Record<"writes" | "deletes" | "runs" | "evals" | "hosts", Reading["hosts"]> & { tools: unknown[] };

export function tasteFacts(r: Seen, x: Dict["taste"]): string[] {
  const [w, d] = [r.writes.length > 0, r.deletes.length > 0];
  const hosts = r.hosts.filter((h) => !h.value.includes(UNKNOWN)).length;
  return [
    ...(w || d ? [w && d ? x.both : w ? x.writes : x.deletes] : []),
    ...(r.runs.length ? [x.runs] : []),
    ...(r.evals.length ? [x.evals] : []),
    ...(hosts > 2 ? [fmt(x.hosts, { n: hosts })] : []), // one or two are often a schema or a link
    ...(r.tools.length > 1 ? [fmt(x.tools, { n: r.tools.length })] : []),
  ].slice(0, 3);
}
