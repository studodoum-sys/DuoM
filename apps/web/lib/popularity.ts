import { and, eq, gte, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import type { Db } from "../db/client";
import { items } from "../db/schema.ts";
import { claimedRepo, namespaceDomain, sameSite } from "./derive.ts";
import { domainVerified, popularityScore } from "./popularity-score.ts";

export { domainVerified, popularityParts, popularityScore } from "./popularity-score.ts";

const DAY = 24 * 3600_000;

async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) await fn(items[i++]);
  }));
}

// null: not found (404). undefined: the request failed (network, rate limit, 5xx) even after retries, so the caller keeps
// what it had: on 2026-12-12 a run of ~28K packages was refused by npm and every failure was saved as "no downloads".
export const getJson = async (url: string, tries = 3, wait = 5_000): Promise<any> => {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { "user-agent": "duom" }, signal: AbortSignal.timeout(10_000) }).catch(() => null);
    if (res?.ok) return res.json().catch(() => undefined);
    if (res?.status === 404) return null;
    if (i < tries - 1) await new Promise((r) => setTimeout(r, wait * (i + 1) * (res?.status === 429 ? 3 : 1)));
  }
  return undefined;
};

// "owner/repo" from any GitHub URL form npm or the registry uses (git+https, .git, ssh, trailing path).
export const repoKey = (u?: string | null) => u?.match(/github\.com[/:]([\w.-]+)\/([\w.-]+?)(\.git)?(\/|#|$)/i)?.slice(1, 3).join("/").toLowerCase() ?? null;

// npm weekly downloads. The registry only lists an npm package whose package.json names this server (mcpName).
async function npmDownloads(ids: string[], failed: Set<string>) {
  const out = new Map<string, number>();
  const api = (path: string) => getJson(`https://api.npmjs.org/downloads/point/last-week/${path}`);
  const plain = ids.filter((id) => !id.startsWith("@"));
  for (let i = 0; i < plain.length; i += 128) {
    const chunk = plain.slice(i, i + 128);
    const j = await api(chunk.join(","));
    if (j === undefined) chunk.forEach((id) => failed.add(id));
    // A single-package answer is not keyed by name.
    if (j?.package) out.set(j.package, j.downloads);
    else for (const [k, v] of Object.entries(j ?? {})) if (v) out.set(k, (v as { downloads: number }).downloads);
  }
  // Scoped packages have no bulk endpoint.
  await pool(ids.filter((id) => id.startsWith("@")), 6, async (id) => {
    const j = await api(id.replace("/", "%2F"));
    if (j === undefined) failed.add(id);
    else if (j?.downloads !== undefined) out.set(id, j.downloads);
  });
  return out;
}

// What the npm package itself declares, checked only for packages big enough to move the ranking:
// its repository, and whether "mcp" appears in its name or keywords. A general library that also ships an MCP
// entry point (color-space, a code analyzer...) is downloaded mostly for other reasons.
async function npmMeta(ids: string[]) {
  const out = new Map<string, { repo: string | null; general: boolean }>();
  await pool(ids, 6, async (id) => {
    const j = await getJson(`https://registry.npmjs.org/${id.replace("/", "%2F")}/latest`);
    if (!j) return;
    const words = `${j.name ?? id} ${(Array.isArray(j.keywords) ? j.keywords : []).join(" ")}`;
    out.set(id, { repo: repoKey(typeof j.repository === "string" ? j.repository : j.repository?.url), general: !/mcp/i.test(words) });
  });
  return out;
}

// A general library's downloads count at this share: they are not MCP use.
export const GENERAL_SHARE = 0.1;

// PyPI weekly downloads from pypistats.org (the registry checks the package README names this server).
// shortcut: one request per package, 2 at a time; move to the BigQuery dataset if the PyPI share grows past a few thousand.
async function pypiDownloads(ids: string[], failed: Set<string>) {
  const out = new Map<string, number>();
  await pool(ids, 2, async (id) => {
    const j = await getJson(`https://pypistats.org/api/packages/${encodeURIComponent(id.toLowerCase())}/recent`);
    if (j === undefined) failed.add(id);
    if (typeof j?.data?.last_week === "number") out.set(id, j.data.last_week);
  });
  return out;
}

// GitHub stars, counted only when the repo belongs to the namespace's GitHub account:
// repository.url is self-declared, so a server could otherwise point at a famous repo and take its stars.
async function githubStars(repos: string[], token: string) {
  const out = new Map<string, { stars: number; site: string | null }>();
  for (let i = 0; i < repos.length; i += 80) {
    const chunk = repos.slice(i, i + 80);
    const query = `{${chunk
      .map((r, k) => {
        const [o, n] = r.split("/");
        return `r${k}: repository(owner: ${JSON.stringify(o)}, name: ${JSON.stringify(n)}) { stargazerCount owner { ... on Organization { websiteUrl } ... on User { websiteUrl } } }`;
      })
      .join("\n")}}`;
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ query }),
    });
    if (!res.ok) throw new Error(`github responded ${res.status}`);
    const { data } = await res.json();
    chunk.forEach((r, k) => data?.[`r${k}`] && out.set(r, { stars: data[`r${k}`].stargazerCount, site: data[`r${k}`].owner?.websiteUrl ?? null }));
  }
  return out;
}


// Listed servers only: nothing else is ranked in front of visitors, and one run counts about 9,000 of them.
const stale = () => and(eq(items.type, "mcp"), eq(items.listed, true), eq(items.status, "active"), or(isNull(items.popularityCheckedAt), lt(items.popularityCheckedAt, new Date(Date.now() - DAY))));

// Refreshes up to `limit` MCP servers whose numbers are missing or a day old. Call repeatedly until remaining is 0.
// Run daily: each call is one batch, so GitHub's hourly limit is spread across calls.
export async function refreshPopularity(db: Db, limit = 3000) {
  const rows = await db
    .select({ name: items.name, repoUrl: items.repoUrl, json: items.serverJson, updatedAt: items.registryUpdatedAt, oldDownloads: items.weeklyDownloads, oldScored: items.scoredDownloads })
    .from(items)
    .where(stale())
    // Never counted first (a plain ascending order put them last, and until 2026-12-26 they were never reached), then the oldest,
    // a popular one counting as half a day older per point: the top is recounted on every run, the long tail in turn.
    .orderBy(sql`${items.popularityCheckedAt} - ${items.popularity} * interval '12 hours' asc nulls first`)
    .limit(limit);

  const pkgs = (r: (typeof rows)[number], type: string) => (r.json?.packages ?? []).filter((p) => p.registryType === type).map((p) => p.identifier);
  const token = process.env.GITHUB_TOKEN;
  const failed = new Set<string>();
  const [npm, pypi, stars] = await Promise.all([
    npmDownloads([...new Set(rows.flatMap((r) => pkgs(r, "npm")))], failed),
    pypiDownloads([...new Set(rows.flatMap((r) => pkgs(r, "pypi")))], failed),
    token
      ? // GitHub refusing or failing (rate limit, 5xx, network) stops the run before anything is written: the next run continues.
        githubStars([...new Set(rows.map((r) => claimedRepo(r.name, r.repoUrl)).filter((r): r is string => !!r))], token).catch((e) => String(e))
      : new Map<string, { stars: number; site: string | null }>(),
  ]);
  if (typeof stars === "string") return { processed: 0, remaining: rows.length, stopped: `GitHub stars query: ${stars}; the next run continues` };
  // A package with 1K+ weekly downloads must declare the same GitHub repo as the server, or its downloads don't count.
  const meta = await npmMeta([...npm].filter(([, d]) => d >= 1000).map(([id]) => id));
  const mismatched: string[] = [];

  const now = new Date();
  await db.transaction(async (tx) => {
    for (const r of rows) {
      const own = repoKey(r.repoUrl);
      let d: number | null = null; // shown: real weekly downloads
      let scored = 0; // counted in the score: general libraries at GENERAL_SHARE
      for (const id of pkgs(r, "npm")) {
        if (!npm.has(id)) continue;
        const m = meta.get(id);
        if (m?.repo && own && m.repo !== own) {
          mismatched.push(`${r.name} ← ${id} (${m.repo})`);
          continue;
        }
        d = (d ?? 0) + npm.get(id)!;
        scored += npm.get(id)! * (m?.general ? GENERAL_SHARE : 1);
      }
      for (const id of pkgs(r, "pypi"))
        if (pypi.has(id)) {
          d = (d ?? 0) + pypi.get(id)!;
          scored += pypi.get(id)!;
        }
      // A download count that could not be fetched keeps yesterday's numbers; tomorrow's run asks again.
      const kept = [...pkgs(r, "npm"), ...pkgs(r, "pypi")].some((id) => failed.has(id));
      if (kept) {
        d = r.oldDownloads;
        scored = r.oldScored ?? r.oldDownloads ?? 0;
      }
      const repo = claimedRepo(r.name, r.repoUrl);
      const g = repo ? stars.get(repo) : undefined;
      // io.github.<login> repos are the login's own; a company namespace needs the account's website to be its domain.
      const s = g && (r.name.startsWith("io.github.") || sameSite(g.site, namespaceDomain(r.name))) ? g.stars : null;
      const popularity = popularityScore({ stars: s, downloads: d === null ? null : scored, updatedAt: r.updatedAt, domainVerified: domainVerified(r.name) });
      await tx.update(items).set({ stars: s, weeklyDownloads: d, scoredDownloads: d === null ? null : Math.round(scored), popularity, popularityCheckedAt: now }).where(eq(items.name, r.name));
    }
  });
  const [{ remaining }] = await db.select({ remaining: sql<number>`count(*)::int` }).from(items).where(stale());
  return { processed: rows.length, remaining, githubStars: !!token, downloadsFailed: failed.size, mismatched };
}

// Every MCP server due again: after GITHUB_TOKEN is first set, so stars arrive today rather than over the next days.
// In batches: one UPDATE over all ~80K rows failed inside PGlite.
export async function recheckAll(db: Db) {
  for (;;) {
    const batch = db.select({ name: items.name }).from(items).where(and(eq(items.type, "mcp"), isNotNull(items.popularityCheckedAt))).limit(5000);
    const done = await db.update(items).set({ popularityCheckedAt: null }).where(inArray(items.name, batch)).returning({ name: items.name });
    if (done.length === 0) return;
  }
}
export const recheckDownloads = (db: Db) => db.update(items).set({ popularityCheckedAt: null }).where(and(eq(items.type, "mcp"), gte(items.weeklyDownloads, 1000)));

// Recomputes every MCP score from the stored numbers (no network): run after the formula changes.
export async function rescorePopularity(db: Db) {
  const rows = await db
    .select({ name: items.name, stars: items.stars, shown: items.weeklyDownloads, scored: items.scoredDownloads, updatedAt: items.registryUpdatedAt })
    .from(items)
    .where(eq(items.type, "mcp"));
  await db.transaction(async (tx) => {
    for (const r of rows)
      await tx.update(items).set({ popularity: popularityScore({ stars: r.stars, downloads: r.scored ?? r.shown, updatedAt: r.updatedAt, domainVerified: domainVerified(r.name) }) }).where(eq(items.name, r.name));
  });
  return { rescored: rows.length };
}
