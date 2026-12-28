// Security advisories that makers publish on their own GitHub repository. Many never reach OSV (on 2026-12-25, 17 servers of
// the 1,500 most popular repositories listed a version with one it did not know), so a job reads the repositories too, and
// osvBatch (lib/code-scan.ts) adds what it found to every answer.
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/client";
import { items } from "../db/schema.ts";
import { claimedRepo } from "./derive.ts";
import type { Fixed, record } from "./fixed.ts";
import type { ServerJson } from "./install-config.ts";
import { within } from "./within.ts";

const LIST = "maker-advisories.json"; // what the site reads
const DAYS = "maker-advisories-days.json"; // when each repository was read, for the job only
const DAY = 86_400_000;

const Advisory = z.object({ id: z.string(), cve: z.string().nullable(), repo: z.string(), key: z.string(), severity: z.string().nullable(), published: z.string(), range: z.string(), fixed: z.string().nullable() });
export type MakerAdvisory = z.infer<typeof Advisory>;

const GHSA = /^GHSA(-[0-9a-z]{4}){3}$/i;
export const isGhsa = (id: string) => GHSA.test(id);
const VERSION = /^v?(\d+(?:\.\d+){0,3})(?:[-+][\w.-]+)?$/;
const PART = /^(<=|>=|<|>|=)?\s*(\S+)$/;

// Below, equal, above: -1, 0, 1. A test version counts as the version it leads to. null: not a version.
export function order(a: string, b: string) {
  const [x, y] = [a, b].map((v) => VERSION.exec(v)?.[1].split(".").map(Number));
  if (!x || !y) return null;
  for (let i = 0; i < 4; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return Math.sign((x[i] ?? 0) - (y[i] ?? 0));
  return 0;
}

// Makers type the range by hand (">= 1.6.2, < 4.2.0"). One that cannot be read, that the fixed version they name
// contradicts, or that has no end matches nothing: a wrong "vulnerable" is worse than a missed one.
export function inRange(version: string, range: string, fixed?: string | null) {
  const parts = range.split(",").map((p) => p.trim()).filter(Boolean);
  const ends = !!fixed || parts.some((p) => !p.startsWith(">"));
  if (!parts.length || !ends) return false;
  if (fixed && (order(version, fixed) ?? -1) >= 0) return false;
  return parts.every((p) => {
    const m = PART.exec(p);
    const o = m && order(version, m[2]);
    if (!m || o === null) return false;
    return m[1] === "<" ? o < 0 : m[1] === "<=" ? o <= 0 : m[1] === ">" ? o > 0 : m[1] === ">=" ? o >= 0 : o === 0;
  });
}

export const packageKey = (type: "npm" | "pypi", name: string) => `${type}:${type === "pypi" ? name.toLowerCase().replace(/[-_.]+/g, "-") : name}`;

const Raw = z.object({
  ghsa_id: z.string().regex(GHSA), cve_id: z.string().nullish(), severity: z.string().nullish(), published_at: z.string(), withdrawn_at: z.string().nullish(),
  vulnerabilities: z.array(z.object({ package: z.object({ ecosystem: z.string(), name: z.string().nullish() }).nullish(), vulnerable_version_range: z.string().nullish(), patched_versions: z.string().nullish() })).nullish(),
});

// GitHub's answer for one repository → the advisories about packages that are this repository's own (`own`, as packageKey):
// anyone can write any package name in their own advisory.
export function readAdvisories(answer: unknown, repo: string, own: Set<string>): MakerAdvisory[] {
  return (Array.isArray(answer) ? answer : []).flatMap((x): MakerAdvisory[] => {
    const a = Raw.safeParse(x).data;
    if (!a || a.withdrawn_at) return [];
    return (a.vulnerabilities ?? []).flatMap((v) => {
      const eco = v.package?.ecosystem.toLowerCase();
      const type = eco === "npm" ? "npm" : eco === "pip" || eco === "pypi" ? "pypi" : null;
      const key = type && v.package?.name ? packageKey(type, v.package.name) : "";
      return own.has(key) && v.vulnerable_version_range
        ? [{ id: a.ghsa_id, cve: a.cve_id ?? null, repo, key, severity: a.severity ?? null, published: a.published_at, range: v.vulnerable_version_range, fixed: v.patched_versions || null }]
        : [];
    });
  });
}

export const affecting = (list: MakerAdvisory[], key: string, version: string) =>
  [...new Set(list.filter((a) => a.key === key && inRange(version, a.range, a.fixed)).map((a) => a.id))];

// In OSV's form, for the code that reads severities, other ids, dates and fixed versions from there.
export function asOsv(list: MakerAdvisory[], id: string) {
  const all = list.filter((a) => a.id === id);
  if (!all.length) return null;
  return {
    id, aliases: all[0].cve ? [all[0].cve] : [], published: all[0].published, database_specific: { severity: all[0].severity },
    affected: all.map((a) => ({ package: { ecosystem: a.key.startsWith("npm:") ? "npm" : "PyPI", name: a.key.slice(a.key.indexOf(":") + 1) }, ranges: [{ events: a.fixed ? [{ fixed: a.fixed }] : [] }] })),
  };
}

const files = () => import("./file-store.ts"); // here, not at the top: node's test runner can't follow its "@/db"
// null: no such file yet. One that is there but cannot be read is an error: writing over it would lose what it holds.
async function readJson(name: string): Promise<unknown> {
  const file = await (await files()).getFile(name);
  return file && JSON.parse(new TextDecoder().decode(file));
}
const writeJson = async (name: string, v: unknown) => (await files()).putFile(name, new TextEncoder().encode(JSON.stringify(v)), "application/json");

let kept: { until: number; list: MakerAdvisory[] } | null = null;
// Kept for an hour; when the file store does not answer, the list read before stays. Throws when there is none.
export async function makerAdvisories(): Promise<MakerAdvisory[]> {
  if (kept && kept.until > Date.now()) return kept.list;
  try {
    kept = { until: Date.now() + 3_600_000, list: z.array(Advisory).parse((await readJson(LIST)) ?? []) };
    return kept.list;
  } catch (e) {
    if (kept) return kept.list;
    throw e;
  }
}

// Which of these only their maker has published so far, and when. The list above holds the ones OSV did not have, but can be hours old:
// one that OSV has by now is left out. No answer in time: the list counts, or "1 of 2" would say that OSV has the other one.
export async function makerOnly(ids: string[], list: MakerAdvisory[] | Promise<MakerAdvisory[]> = makerAdvisories(), ms = 3000): Promise<Map<string, string>> {
  const own = (await within(ms, Promise.resolve(list).catch(() => null))) ?? [];
  const mine = [...new Set(ids)].flatMap((id) => own.find((a) => a.id === id) ?? []);
  const there = await Promise.all(mine.slice(0, 20).map(({ id }) => within(ms, fetch(`https://api.osv.dev/v1/vulns/${id}`, { signal: AbortSignal.timeout(ms) }).then((r) => r.ok, () => false))));
  return new Map(mine.filter((_, i) => !there[i]).map((a) => [a.id, a.published]));
}

// closed: gone, or blocked by GitHub (also a 403). limit: out of questions for this hour, the next run goes on from here.
export function outcome(res: Response | null): "ok" | "closed" | "limit" | "failed" {
  if (!res) return "failed";
  if (res.ok) return "ok";
  if (res.status === 429 || (res.status === 403 && (res.headers.has("retry-after") || res.headers.get("x-ratelimit-remaining") === "0"))) return "limit";
  return [403, 404, 451].includes(res.status) ? "closed" : "failed";
}

const repoOf = sql<string>`lower(regexp_replace(substr(${items.repoUrl}, 20), '(\\.git)?/?$', ''))`;
const listed = and(eq(items.type, "mcp"), isNull(items.hiddenAt), eq(items.status, "active"), sql`${items.kinds} && array['npm', 'pypi']::text[]`, sql`${items.repoUrl} like 'https://github.com/%'`);

// Reads up to `limit` repositories (the workflow's token may ask GitHub 1,000 times an hour). Every day: the ones with
// advisories and the `daily` most popular; every two weeks: the rest. Run it four times a day.
// shortcut: the newest 100 advisories of a repository; read more pages when one repository has more that still matter.
export async function refreshMakerAdvisories(db: Db, limit = 900, daily = 1000) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return { stopped: "GITHUB_TOKEN is not set" };
  const today = Math.floor(Date.now() / DAY);
  const list = z.array(Advisory).parse((await readJson(LIST)) ?? []);
  const days = z.record(z.string(), z.number()).parse((await readJson(DAYS)) ?? {});
  const { FIXED_FILE, FixedFile, MONTH } = await import("./fixed.ts");
  const recent = (a: { published: string }) => Date.now() - Date.parse(a.published) < MONTH;
  const shown = FixedFile.parse((await readJson(FIXED_FILE)) ?? { at: "", list: [], to: {}, names: {} }).list; // what /fixed holds
  const shownRepos = shown.filter(recent).map((a) => a.repo);
  const has = new Set([...list.map((a) => a.repo), ...shownRepos]);
  const repos = (await db.select({ repo: repoOf }).from(items).where(listed).groupBy(repoOf).orderBy(sql`max(${items.popularity}) desc`)).map((r) => r.repo).filter((r) => /^[\w.-]+\/[\w.-]+$/.test(r));
  const due = repos.filter((r, place) => today - (days[r] ?? 0) >= (has.has(r) || place < daily ? 1 : 14));
  const queue = [...due.filter((r) => has.has(r)), ...due.filter((r) => !has.has(r))].slice(0, limit);

  const answers = new Map<string, unknown[]>();
  let i = 0, stop = false, failed = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < queue.length && !stop) {
      const repo = queue[i++];
      const res = await fetch(`https://api.github.com/repos/${repo}/security-advisories?state=published&per_page=100`, { headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "duom" }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
      const said = outcome(res);
      if (said === "limit" || Number(res?.headers.get("x-ratelimit-remaining") ?? 999) < 50) stop = true; // a few are left for the other jobs
      const body: unknown = res?.ok ? await res.json().catch(() => null) : null;
      if (Array.isArray(body)) answers.set(repo, body);
      if (Array.isArray(body) || said === "closed") days[repo] = today; // a closed one keeps what was read before
      else failed++;
    }
  }));

  const some = [...answers].filter(([, a]) => a.length).map(([r]) => r);
  // The repositories of /fixed too: it needs the server's name of every package fixed in the last 30 days.
  const unread = list.filter((a) => !answers.has(a.repo));
  const asked = [...new Set([...some, ...shownRepos, ...unread.filter(recent).map((a) => a.repo)])];
  const packages = sql<ServerJson["packages"]>`(select jsonb_agg(jsonb_build_object('registryType', p->'registryType', 'identifier', p->'identifier')) from jsonb_array_elements(${items.serverJson}->'packages') p)`;
  const servers = asked.length ? await db.select({ name: items.name, repoUrl: items.repoUrl, packages }).from(items).where(and(listed, sql`${repoOf} = any(array[${sql.join(asked.map((r) => sql`${r}`), sql`, `)}]::text[])`)).orderBy(sql`${items.popularity} desc`) : [];
  // The registry checks that a package names its server; the namespace must also be the repository's own account.
  const own = new Map<string, Set<string>>();
  const names: Record<string, string> = {}; // each package's most popular server
  for (const s of servers) {
    const repo = claimedRepo(s.name, s.repoUrl);
    if (!repo) continue;
    const keys = (s.packages ?? []).flatMap((p) => (p.registryType === "npm" || p.registryType === "pypi" ? [packageKey(p.registryType, p.identifier)] : []));
    own.set(repo, new Set([...(own.get(repo) ?? []), ...keys]));
    for (const k of keys) names[k] ??= s.name;
  }
  const found = some.flatMap((r) => readAdvisories(answers.get(r), r, own.get(r) ?? new Set()));
  // OSV's answer about each one, as in Fixed (lib/fixed.ts). One that OSV has is asked there, with its reviewed ranges.
  const osv = new Map<string, string | null>();
  const ids = [...new Set([...found, ...unread.filter(recent)].map((a) => a.id))];
  await Promise.all(Array.from({ length: 10 }, async () => {
    for (let id = ids.pop(); id; id = ids.pop()) {
      const res = await fetch(`https://api.osv.dev/v1/vulns/${id}`, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
      if (res?.status === 404) osv.set(id, null);
      else if (res?.ok) osv.set(id, Reviewed.safeParse(await res.json().catch(() => null)).data?.database_specific.github_reviewed_at ?? "");
    }
  }));
  const all = [...unread, ...found];
  const next = all.filter((a) => typeof osv.get(a.id) !== "string");
  await writeJson(LIST, next);
  const fixed = await saveFixed(shown, { found: all, osv, read: new Set(answers.keys()), now: Date.now() }, names).catch((e: unknown) => {
    for (const r of asked) delete days[r]; // read again in the next run: what was new would be lost
    return { error: String(e) };
  });
  await writeJson(DAYS, days);
  return { repositories: repos.length, read: answers.size, failed, waiting: due.length - answers.size, withAdvisories: some.length, notInOsv: next.length, fixed };
}

const Reviewed = z.object({ database_specific: z.object({ github_reviewed_at: z.string() }) });

// What /fixed shows. After the list above is written: the version to change to is chosen with it. When npm, PyPI or OSV does
// not answer, a package has none: the one from the last run may have a problem that is known by now.
async function saveFixed(before: Fixed[], news: Parameters<typeof record>[1], servers: Record<string, string>) {
  const { FIXED_FILE, MONTH, record } = await import("./fixed.ts");
  const { recommended } = await import("./pins");
  const list = record(before, news);
  const keys = [...new Set(list.filter((a) => news.now - Date.parse(a.published) < MONTH && servers[a.key]).map((a) => a.key))];
  const names = Object.fromEntries(keys.map((k) => [k, servers[k]]));
  const to: Record<string, string> = {};
  let i = 0, failed = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < keys.length) {
      const key = keys[i++];
      const ask = () => recommended(key).catch(() => ({ state: "failed" }) as const);
      let answer = await ask();
      if (answer.state === "failed") answer = await ask();
      if (answer.state === "ok") to[key] = answer.pin.version;
      else if (answer.state === "failed") failed++;
    }
  }));
  await writeJson(FIXED_FILE, { at: new Date(news.now).toISOString(), failed, list, to, names });
  return { advisories: list.length, packages: keys.length, versions: Object.keys(to).length, failed };
}
