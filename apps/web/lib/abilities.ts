// What a package's code can do, read from its syntax tree and never run: the addresses it talks to, the settings it reads,
// the commands it runs, the files it touches, and the tools it gives the agent. Every finding names its file and line.
// The parsers are TypeScript's and Lezer's; reading abilities out of their trees is DuoM's own.
// A static read has limits: an address or a command put together while running shows as UNKNOWN, and code fetched later
// is not in the package at all.
import { readJs } from "./abilities-js.ts";
import { readPy } from "./abilities-py.ts";
import { type Abilities, type CodeFile, type Found, type Kind, KINDS, type Site, type Span, type Unit, UNKNOWN } from "./abilities-shared.ts";
import { timedOut, timeLimit } from "./time-limit.ts";

export { type Abilities, type CodeFile, type CodeTool, type Found, hostOf, type Kind, KINDS, UNKNOWN } from "./abilities-shared.ts";

const JS = /\.[cm]?[jt]sx?$/i;
const PY = /\.py$/i;
// Tests, examples and other people's packages are not this server's code.
const NOT_RUN = /(^|\/)(node_modules|site-packages|\.venv|venv|tests?|testing|__tests__|__mocks__|e2e|test-?utils|spec|fixtures?|examples?|demo|benchmarks?|docs?)(\/|$)|\.(test|spec|e2e|config|stories)\.[cm]?[jt]sx?$|\.d\.[cm]?ts$|(^|\/)scripts\/(release|publish|build|bump|sync|deploy|ci)[\w.-]*$|(^|\/)(demo\.[cm]?js|test_[^/]*\.py|[^/]*_test\.py|conftest\.py)$/i;
const KEEP_AT = 3;

type Piece = Span & { unit: Unit };

// Names too common to say which function is meant.
const VAGUE =
  /^(get|set|has|add|push|map|then|catch|call|apply|bind|parse|log|on|off|emit|next|use|run|from|of|join|split|toString|trim|close|end|write|read|send|test|exec|start|stop|init|default|constructor|filter|forEach|find|keys|values|items|append|update|format|strip|entries|delete|clear|text|json|main|open|release|cancel|result|replace|match|concat|slice|splice|sort|some|every|reduce|pop|shift|includes|__init__)$/;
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

// The functions a Python import can mean: acme.box is acme/box.py when that has one, or else (common names aside) any file of acme.
function meant(there: Piece[], from: string, common: boolean): Piece[] {
  const names = from.split(".");
  const parts = (p: Piece) => p.unit.path.replace(/(\/__init__)?\.py$/, "").split("/");
  const exact = there.filter((p) => names.includes(parts(p).at(-1) ?? ""));
  return exact.length || common ? exact : there.filter((p) => !names[0] || parts(p).includes(names[0]));
}

// The abilities reachable from a tool's code: its own lines, then every function of the package it calls, and so on.
// A call is followed only when one function (or two, for a source next to its build) can be meant: what cannot be told is left out.
// others: the parts of a file that run for another tool (case "other":).
function reach(roots: Piece[], anywhere: Map<string, Piece[]>, each?: (p: Piece, s: Site) => void, others?: (u: Unit) => Span[]): Kind[] {
  const can = new Set<Kind>();
  const seen = new Set<string>();
  const queue = [...roots];
  // Making an object runs its constructor, not its other methods.
  const follow = (x: Piece) => {
    const init = x.unit.inits?.get(x.from);
    if (init !== null) queue.push(init ? { ...init, unit: x.unit } : x);
  };
  for (let steps = 0; queue.length && steps < MAX_STEPS + roots.length; steps++) {
    const p = queue.shift();
    if (!p) break;
    const key = `${p.unit.path}:${p.from}:${p.to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const { from, to } = p;
    const inner = each || !roots.includes(p) ? [...inside(p.unit.defs ?? [], { from: from + 1, to })] : [];
    for (const o of others?.(p.unit) ?? []) if (o.from > from && o.to <= to) inner.push({ pos: o.from, to: o.to });
    const later = (pos: number) => inner.some((d) => pos >= d.pos && pos < d.to);
    for (const s of inside(p.unit.sites, p)) if (s.kind !== "env" && s.kind !== "listens" && !later(s.pos)) {
      can.add(s.kind);
      each?.(p, s);
    }
    for (const c of inside(p.unit.calls, p)) {
      // What runs on import has to be certain: "a,b".partition(",") is not the package's own partition.
      if (c.outside || later(c.pos) || (each && (c.passed || !c.from))) continue;
      const unit = p.unit;
      const on = c.of && (unit.imported.get(c.of) ?? c.of);
      // store.save() of a store it was given: class Store, when there is one.
      const names = on ? [`${on}.${c.name}`, `${on[0].toUpperCase()}${on.slice(1)}.${c.name}`] : [];
      const exact = names.map((m) => unit.fns.get(m)?.map((s) => ({ ...s, unit })) ?? anywhere.get(m)).find(Boolean);
      if (exact) {
        if (exact.length <= 2) exact.forEach(follow);
        continue;
      }
      const common = VAGUE.test(c.name) || c.name.length < 3;
      const named = !!c.from && c.from !== ".";
      // get() of an object nobody knows is not this file's own get().
      const here = !c.local && (named || (c.from !== "." && (each || common))) ? undefined : unit.fns.get(c.name);
      if (here?.length === 1) follow({ ...here[0], unit });
      const original = unit.imported.get(c.name);
      if (here || (c.local && !original) || (common && !named)) continue;
      const same = anywhere.get(original ?? c.name) ?? [];
      const there = named ? meant(same, c.from ?? "", common) : same;
      if (there.length <= 2) there.forEach(follow);
    }
  }
  return KINDS.filter((k) => can.has(k));
}

const put = (m: Map<string, Piece[]>, name: string, unit: Unit, span: Span) => {
  const list = m.get(name);
  if (list) list.push({ ...span, unit });
  else m.set(name, [{ ...span, unit }]);
};

// Commands, written-out code and requests that run as soon as the package is imported (or, for a source archive's
// setup.py, installed): "curl (acme/__init__.py)". Honest packages seldom do it; hacked releases of Python packages mostly
// start this way.
function onLoadOf(units: Unit[], anywhere: Map<string, Piece[]>): Found[] {
  const found = new Map<string, string>();
  for (const unit of units)
    if (unit.loads?.length)
      reach(unit.loads.map((s) => ({ ...s, unit })), anywhere, (p, s) => {
        const value = `${s.value} (${p.unit.path})`;
        // An address counts when it is contacted there, not when it is only written down.
        const runs = s.kind === "runs" || s.kind === "evals" || (s.kind === "hosts" && p.unit.calls.some((c) => c.pos === s.pos));
        if (runs && !found.has(value)) found.set(value, p.unit.where(s.pos));
      });
  return [...found].map(([value, at]) => ({ value, at: [at] }));
}

function toolsOf(units: Unit[], anywhere: Map<string, Piece[]>): Abilities["tools"] {
  const chosen = new Map<string, Piece[]>();
  for (const u of units) for (const c of u.chosen) put(chosen, c.name, u, c.span);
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
  const byUnit = new Map(units.map((u) => [u, u.chosen.filter((c) => found.has(c.name))]));
  return [...found.values()].map(({ roots, ...t }) => {
    const others = (u: Unit) => (byUnit.get(u) ?? []).flatMap((c) => (c.name === t.name ? [] : [c.span]));
    // A tool called check, registered with its code: if (command === "check") elsewhere is the package's command line.
    const complete = /^[a-z]+$/.test(t.name) && roots.some((r) => [...inside(r.unit.calls, r)].some((c) => !c.outside && !/tool$/i.test(c.name) && (r.unit.fns.has(c.name) || anywhere.has(r.unit.imported.get(c.name) ?? c.name))));
    return { ...t, can: reach([...roots, ...((!complete && chosen.get(t.name)) || [])], anywhere, undefined, others) };
  });
}

// Milliseconds for one file and for the whole package. Honest ones need a few seconds (1 MB of bundled code: 5 s).
export type Limits = { file: number; all: number };
export const LIMITS: Limits = { file: 120_000, all: 600_000 };

// Throws when the package takes longer than that.
export async function abilitiesOf(files: CodeFile[], { file, all }: Limits = LIMITS): Promise<Abilities> {
  const until = Date.now() + all;
  // A folder with an index.html is a web page's: its scripts run in the browser, not in the server.
  const pages = files.flatMap((x) => (/\/index\.html$/i.test(x.path) ? [x.path.slice(0, -"index.html".length)] : []));
  const units: Unit[] = [];
  let unread = 0;
  for (const { path, text } of files) {
    const read = JS.test(path) ? readJs : PY.test(path) ? readPy : null;
    if (!read || NOT_RUN.test(path) || pages.some((p) => path.startsWith(p))) continue;
    try {
      units.push(timeLimit(Math.min(file, until - Date.now()), () => read(path, text)));
    } catch (e) {
      if (timedOut(e)) throw e;
      unread++; // nested thousands deep: the walk runs out of stack
    }
    await new Promise((next) => setImmediate(next)); // a large package takes seconds: let other requests in between files
  }
  return timeLimit(Math.min(file, until - Date.now()), () => together(units, unread));
}

function together(units: Unit[], unread: number): Abilities {
  for (const u of units) {
    u.sites.sort((a, b) => a.pos - b.pos);
    u.calls.sort((a, b) => a.pos - b.pos);
  }
  const anywhere = new Map<string, Piece[]>();
  for (const u of units) for (const [name, spans] of u.fns) for (const s of spans) put(anywhere, name, u, s);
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
    tools: toolsOf(units, anywhere),
    onLoad: onLoadOf(units, anywhere),
    signals: [...new Map(units.flatMap((u) => u.signals).map((s) => [s.ruleId, s])).values()],
    files: units.length,
    unread,
  };
}
