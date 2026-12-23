// What changed in a package's code between two versions: only what someone deciding whether to update needs to see.
import { type Kind, KINDS, UNKNOWN } from "./abilities-shared.ts";
import { fmt } from "./i18n/config.ts";
import type { Dict } from "./i18n/en.ts";
import type { Reading } from "./reading.ts";
import type { Signal } from "./signals.ts";

type Tool = Reading["tools"][number];
export type ToolChange = { name: string; at: string; gained: Kind[]; description?: { before: string; after: string }; readOnly?: { before: boolean | null; after: boolean | null } };
export type Changes = {
  added: Pick<Reading, Kind>;
  removed: Pick<Reading, Kind>;
  // Kinds the older version did not have at all: it now runs commands, now deletes files.
  first: Kind[];
  // renamed: tavily-search is now tavily_search, so a permission given to the old name no longer applies.
  tools: { added: Tool[]; removed: string[]; renamed: { before: string; after: string; at: string }[]; changed: ToolChange[] };
  signals: { added: Reading["signals"]; removed: Reading["signals"] };
  install: string[];
  onLoad: Reading["onLoad"];
  outside: string[];
  deps: { added: string[]; removed: string[] };
  // Published by an account that could not publish it before. A move to signed publishing from GitHub Actions is not one.
  publisher: { before: string; after: string } | null;
  lostProvenance: boolean;
};

const minus = <T,>(a: T[], b: T[], key: (x: T) => string) => {
  const have = new Set(b.map(key));
  return a.filter((x) => !have.has(key(x)));
};
const flat = (s: string) => s.replace(/\s+/g, " ").trim();

export function changesOf(a: Reading, b: Reading): Changes {
  const kinds = (x: Reading, y: Reading) => {
    const of = (k: Kind) => minus(x[k], y[k], (f) => f.value);
    return { hosts: of("hosts"), env: of("env"), runs: of("runs"), writes: of("writes"), deletes: of("deletes"), reads: of("reads"), evals: of("evals"), listens: of("listens") };
  };
  const now = new Set(b.tools.map((t) => t.name));
  const plain = (name: string) => name.toLowerCase().replace(/[^a-z\d]/g, "");
  const gone = new Map(a.tools.filter((t) => !now.has(t.name)).map((t) => [plain(t.name), t]));
  const same = new Map(a.tools.map((t) => [t.name, t]));
  // The tool as it was in the older version, under its old name if only the way of writing changed.
  const old = (t: Tool) => same.get(t.name) ?? gone.get(plain(t.name));
  const renamed = b.tools.flatMap((t) => {
    const was = old(t);
    return was && was.name !== t.name ? [{ before: was.name, after: t.name, at: t.at }] : [];
  });
  const kept = new Set(renamed.map((r) => r.before));
  const changed = b.tools.flatMap((t): ToolChange[] => {
    const was = old(t);
    if (!was) return [];
    const gained = t.can.filter((k) => !was.can.includes(k));
    const said = flat(was.description) !== flat(t.description);
    const hint = was.readOnly !== t.readOnly;
    if (!gained.length && !said && !hint) return [];
    return [{ name: t.name, at: t.at, gained, ...(said && { description: { before: was.description, after: t.description } }), ...(hint && { readOnly: { before: was.readOnly, after: t.readOnly } }) }];
  });
  const byRule = (s: Reading["signals"][number]) => s.ruleId;
  return {
    added: kinds(b, a),
    removed: kinds(a, b),
    first: KINDS.filter((k) => !a[k].length && b[k].length),
    tools: { added: b.tools.filter((t) => !old(t)), removed: a.tools.map((t) => t.name).filter((name) => !now.has(name) && !kept.has(name)), renamed, changed },
    signals: { added: minus(b.signals, a.signals, byRule), removed: minus(a.signals, b.signals, byRule) },
    install: minus(b.install, a.install, (x) => x),
    onLoad: minus(b.onLoad, a.onLoad, (f) => f.value),
    // By name: a new branch or commit of the same address is an ordinary update.
    outside: minus(b.outside, a.outside, (x) => x.replace(/(.)@.*/, "$1")),
    deps: { added: minus(b.deps, a.deps, (x) => x), removed: minus(a.deps, b.deps, (x) => x) },
    publisher: a.publisher && b.publisher && a.publisher !== b.publisher && !a.maintainers.includes(b.publisher) && !(b.publisher === "GitHub Actions" && b.provenance) ? { before: a.publisher, after: b.publisher } : null,
    lostProvenance: a.provenance === true && b.provenance === false,
  };
}

// What to know before changing a version: the addresses the new code contacts and the programs it starts that the old one did
// not. null: one of them was not read, or not all of it, and then nothing is said about what is new.
export type Gains = { hosts: string[]; runs: string[] };
export function gains(a: Reading | null, b: Reading | null): Gains | null {
  if (!a?.files || !b?.files || a.unread || b.unread) return null;
  const { added, install, onLoad } = changesOf(a, b);
  return { hosts: added.hosts.map((f) => f.value), runs: [...new Set([...install, ...[...onLoad, ...added.runs].map((f) => f.value)])] };
}

export const canText = (can: Kind[], t: Dict) => can.flatMap((k) => t.code.can[k] ?? []).join(", ");

// at: the line in the newer version it is about. severity and evidence: a new risk signal.
export type Telling = { text: string; at?: string; severity?: Signal["severity"]; evidence?: string };
const NEW_KINDS: Kind[] = ["runs", "deletes", "writes", "evals", "hosts"];
// What to look at before updating, the most telling first. A longer list of addresses alone is not here: most updates bring one.
export function telling(x: Changes, t: Dict): Telling[] {
  const c = t.compare;
  const kinds = NEW_KINDS.filter((k) => x.first.includes(k));
  const by = (k: Kind) => x.tools.changed.filter((c) => c.gained.includes(k));
  return [
    ...x.signals.added.map((s) => ({ text: t.signals.messages[s.message] ?? s.message, severity: s.severity, evidence: s.evidence })),
    ...(x.publisher ? [{ text: fmt(c.publisher, x.publisher) }] : []),
    ...(x.lostProvenance ? [{ text: c.provenance }] : []),
    ...(x.install.length ? [{ text: fmt(c.install, { list: x.install.join(", ") }) }] : []),
    ...(x.onLoad.length ? [{ text: fmt(c.onLoad, { list: x.onLoad.slice(0, 5).map((f) => f.value.replace(UNKNOWN, "…")).join(", ") }), at: x.onLoad[0].at[0] }] : []),
    ...(x.outside.length ? [{ text: fmt(c.outside, { list: x.outside.slice(0, 5).join(", ") }) }] : []),
    ...kinds.map((k) => ({ text: fmt(c.newKind, { can: canText([k], t) }), at: x.added[k][0]?.at[0] })),
    // Tools that were there before and can now do more. When most of them do, one line says it for all.
    ...(["runs", "deletes"] as const).flatMap((k): Telling[] => {
      const tools = by(k);
      const can = canText([k], t);
      return tools.length > 3 ? [{ text: fmt(c.toolsGained, { n: tools.length, can, list: tools.slice(0, 3).map((x) => x.name).join(", ") }) }] : tools.map((x) => ({ text: fmt(c.toolGained, { tool: x.name, can }), at: x.at }));
    }),
  ];
}

// The same maker's other address (www. beside api.) is not news. On these, every customer has the part before the name.
// shortcut: a short list instead of the whole public suffix list; add a host here when two strangers' addresses count as one.
const SHARED = /(^|\.)((co|com|org|net|gov|ac|or|go|ne)\.[a-z]{2}|(workers|pages|fly|deno)\.dev|(vercel|netlify|web|run|herokuapp|firebaseapp|onrender|railway|ngrok-free|streamlit)\.app|(github|gitlab|ngrok)\.io|(herokuapp|amazonaws|onrender|appspot|firebaseapp|googleapis|cloudfunctions|firebaseio)\.com|(azurewebsites|cloudfront|windows|azureedge)\.net|supabase\.co|hf\.space)$/;
const site = (host: string) => {
  const two = host.split(".").slice(-2).join(".");
  return SHARED.test(two) || SHARED.test(host.split(".").slice(-3).join(".")) ? host : two;
};
// Programs that only look at or stop the server's own processes, or open a page in the browser.
const HOUSEKEEPING = /^(ps|kill|pkill|pgrep|taskkill|tasklist|where|which|uname|sysctl|stat|lsof|netstat|open|xdg-open|explorer|start|sleep|echo|true|log)(\.exe)?$/i;
const some = (list: string[]) => list.slice(0, 3).join(", ") + (list.length > 3 ? ` +${list.length - 3}` : "");

// What a watcher is told about a new release: only what the server starts to do. Not: files it now writes, and tools
// that gained something the server already did (code moved to a shared file gives it to every tool at once).
// before: the older reading, for the places it already went.
export function news(x: Changes, before: Pick<Reading, "hosts">, t: Dict): string[] {
  const [c, m] = [t.compare, t.watch.mail];
  const known = new Set(before.hosts.map((h) => site(h.value)));
  const named = (k: "hosts" | "runs") => x.added[k].map((f) => f.value).filter((v) => v !== UNKNOWN);
  const hosts = named("hosts").filter((h, i, all) => !known.has(site(h)) && all.findIndex((x) => site(x) === site(h)) === i);
  const runs = named("runs").filter((r) => !HOUSEKEEPING.test(r));
  // Said by name below when there is a name.
  const kinds = (["runs", "deletes", "evals", "hosts"] as const).filter((k) => x.first.includes(k) && !(k === "runs" && runs.length) && !(k === "hosts" && hosts.length));
  return [
    ...x.signals.added.filter((s) => s.severity === "high" || s.severity === "medium").map((s) => t.signals.messages[s.message] ?? s.message),
    ...(x.publisher ? [fmt(c.publisher, x.publisher)] : []),
    ...(x.lostProvenance ? [c.provenance] : []),
    ...(x.install.length ? [fmt(c.install, { list: some(x.install) })] : []),
    ...(kinds.length ? [fmt(c.newKind, { can: canText(kinds, t) })] : []),
    ...(hosts.length ? [fmt(m.newHosts, { list: some(hosts) })] : []),
    ...(runs.length ? [fmt(m.newRuns, { list: some(runs) })] : []),
  ];
}

export type Piece = { text: string; is: "same" | "added" | "removed" };
const MAX_WORDS = 700;
// The words of a description that went and came, in reading order: a changed sentence in a long text is easy to miss.
export function wordDiff(before: string, after: string): Piece[] {
  const [a, b] = [before, after].map((s) => flat(s).split(" ").filter(Boolean));
  const out: Piece[] = [];
  const put = (is: Piece["is"], word: string) => {
    const last = out.at(-1);
    if (last?.is === is) last.text += ` ${word}`;
    else out.push({ text: word, is });
  };
  if (a.length > MAX_WORDS || b.length > MAX_WORDS) return [{ text: a.join(" "), is: "removed" }, { text: b.join(" "), is: "added" }];
  // common[i][j]: the most words a from i and b from j have in common, in order.
  const common = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) put("same", a[(j++, i++)]);
    else if (i < a.length && (j === b.length || common[i + 1][j] >= common[i][j + 1])) put("removed", a[i++]);
    else put("added", b[j++]);
  }
  return out;
}
