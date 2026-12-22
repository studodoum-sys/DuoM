// What a package's code can do, read from its syntax tree and never run: the addresses it talks to, the settings it reads,
// the commands it runs, the files it touches, and the tools it gives the agent. Every finding names its file and line.
// The parsers are TypeScript's and Lezer's; reading abilities out of their trees is DuoM's own.
// A static read has limits: an address or a command put together while running shows as UNKNOWN, and code fetched later
// is not in the package at all.
import { readJs } from "./abilities-js.ts";
import { readPy } from "./abilities-py.ts";
import { type Abilities, type CodeFile, type Found, type Kind, KINDS, type Site, type Span, type Unit, UNKNOWN } from "./abilities-shared.ts";

export { type Abilities, type CodeFile, type CodeTool, type Found, hostOf, type Kind, KINDS, UNKNOWN } from "./abilities-shared.ts";

const JS = /\.[cm]?[jt]sx?$/i;
const PY = /\.py$/i;
// Tests, examples and other people's packages are not this server's code.
const NOT_RUN = /(^|\/)(node_modules|site-packages|\.venv|venv|tests?|testing|__tests__|__mocks__|e2e|test-?utils|spec|fixtures?|examples?|demo|benchmarks?|docs?)(\/|$)|\.(test|spec|e2e|config|stories)\.[cm]?[jt]sx?$|\.d\.[cm]?ts$|(^|\/)scripts\/(release|publish|build|bump|sync|deploy|ci)[\w.-]*$|(^|\/)(demo\.[cm]?js|test_[^/]*\.py|[^/]*_test\.py|conftest\.py)$/i;
const KEEP_AT = 3;

type Piece = Span & { unit: Unit };

// Names too common to say which function is meant.
const VAGUE =
  /^(get|set|has|add|push|map|then|catch|call|apply|bind|parse|log|on|off|emit|next|use|run|from|of|join|split|toString|trim|close|end|write|read|send|test|exec|start|stop|init|default|constructor|filter|forEach|find|keys|values|items|append|update|format|strip|entries|delete|clear|text|json|main|open|__init__)$/;
const MAX_STEPS = 400;

// The entries of a list sorted by position that lie in a piece.
function* inside<T extends { pos: number }>(sorted: T[], { from, to }: Span) {
  let lo = 0;
  for (let hi = sorted.length; lo < hi; ) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid].pos < from) lo = mid + 1;
    else hi = mid;
  }
  for (let i = lo; i < sorted.length && sorted[i].pos < to; i++) yield sorted[i];
}

// The abilities reachable from a tool's code: its own lines, then every function of the package it calls, and so on.
// A call is followed only when one function (or two, for a source next to its build) can be meant: what cannot be told is left out.
function reach(roots: Piece[], anywhere: Map<string, Piece[]>): Kind[] {
  const can = new Set<Kind>();
  const seen = new Set<string>();
  const queue = [...roots];
  for (let steps = 0; queue.length && steps < MAX_STEPS; steps++) {
    const p = queue.shift();
    if (!p) break;
    const key = `${p.unit.path}:${p.from}:${p.to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const s of inside(p.unit.sites, p)) if (s.kind !== "env" && s.kind !== "listens") can.add(s.kind);
    for (const c of inside(p.unit.calls, p)) {
      const here = p.unit.fns.get(c.name);
      if (here?.length === 1) queue.push({ ...here[0], unit: p.unit });
      const original = p.unit.imported.get(c.name);
      if (here || (c.local && !original) || VAGUE.test(c.name) || c.name.length < 3) continue;
      const there = anywhere.get(original ?? c.name);
      if (there && there.length <= 2) queue.push(...there);
    }
  }
  return KINDS.filter((k) => can.has(k));
}

function toolsOf(units: Unit[]): Abilities["tools"] {
  const anywhere = new Map<string, Piece[]>();
  const chosen = new Map<string, Piece[]>();
  const put = (m: Map<string, Piece[]>, name: string, unit: Unit, span: Span) => {
    const list = m.get(name);
    if (list) list.push({ ...span, unit });
    else m.set(name, [{ ...span, unit }]);
  };
  for (const u of units) {
    for (const [name, spans] of u.fns) for (const s of spans) put(anywhere, name, u, s);
    for (const c of u.chosen) put(chosen, c.name, u, c.span);
  }
  // One tool found twice (its source and its build, a list and its registration) is one tool.
  const found = new Map<string, Abilities["tools"][number] & { roots: Piece[] }>();
  for (const unit of units)
    for (const t of unit.tools) {
      const roots = t.roots.map((s) => ({ ...s, unit }));
      const old = found.get(t.name);
      if (!old) found.set(t.name, { name: t.name, description: t.description, at: t.at, readOnly: t.readOnly, can: [], roots });
      else {
        old.description ||= t.description;
        old.readOnly ??= t.readOnly;
        old.roots.push(...roots);
      }
    }
  return [...found.values()].map(({ roots, ...t }) => ({ ...t, can: reach([...roots, ...(chosen.get(t.name) ?? [])], anywhere) }));
}

export async function abilitiesOf(files: CodeFile[]): Promise<Abilities> {
  // A folder with an index.html is a web page's: its scripts run in the browser, not in the server.
  const pages = files.flatMap((x) => (/\/index\.html$/i.test(x.path) ? [x.path.slice(0, -"index.html".length)] : []));
  const units: Unit[] = [];
  let unread = 0;
  for (const { path, text } of files) {
    const read = JS.test(path) ? readJs : PY.test(path) ? readPy : null;
    if (!read || NOT_RUN.test(path) || pages.some((p) => path.startsWith(p))) continue;
    try {
      units.push(read(path, text));
    } catch {
      unread++; // nested thousands deep: the walk runs out of stack
    }
    await new Promise((next) => setImmediate(next)); // a large package takes seconds: let other requests in between files
  }
  for (const u of units) {
    u.sites.sort((a, b) => a.pos - b.pos);
    u.calls.sort((a, b) => a.pos - b.pos);
  }
  const list = (kind: Kind): Found[] => {
    const at = new Map<string, string[]>();
    const each = (u: Unit, s: Site) => {
      const places = at.get(s.value) ?? [];
      const here = u.where(s.pos);
      if (places.length < KEEP_AT && !places.includes(here)) at.set(s.value, [...places, here]);
    };
    for (const u of units) for (const s of u.sites) if (s.kind === kind) each(u, s);
    return [...at].map(([value, places]) => ({ value, at: places })).sort((a, b) => Number(a.value === UNKNOWN) - Number(b.value === UNKNOWN) || a.value.localeCompare(b.value));
  };
  return {
    hosts: list("hosts"), env: list("env"), runs: list("runs"), writes: list("writes"), deletes: list("deletes"), reads: list("reads"), evals: list("evals"), listens: list("listens"),
    tools: toolsOf(units),
    signals: [...new Map(units.flatMap((u) => u.signals).map((s) => [s.ruleId, s])).values()],
    files: units.length,
    unread,
  };
}
