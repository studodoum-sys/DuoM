import { mergeCodeSignals, refreshCodeSignals } from "./code-scan.ts";
import { domainVerified, popularityScore } from "./popularity-score.ts";
import { isDeepStrictEqual } from "node:util";
import { and, desc, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { items, syncRuns } from "@/db/schema";
import type { ServerJson } from "./install-config";
import { derive } from "./derive";
import { repoKey } from "./popularity";
import { belongs, KNOWN, knownJson, knownName, knownPackage } from "./known-servers";
import { lookUpPackage, lookUpRepo } from "./submit";
import { VENDOR_SERVERS } from "./vendors";

const API = "https://registry.modelcontextprotocol.io/v0/servers";
const META = "io.modelcontextprotocol.registry/official";
type Entry = { server: ServerJson; _meta: Record<string, { status: string; updatedAt: string; publishedAt: string }> };

export const toRow = (s: ServerJson, status: string, updatedAt: Date, publishedAt: Date) => ({
  name: s.name,
  description: s.description ?? "",
  version: s.version,
  repoUrl: s.repository?.url && s.repository.url.length <= 500 ? s.repository.url : null, // items_list_index can't hold very long text
  websiteUrl: s.websiteUrl ?? null,
  kinds: [...new Set([...(s.packages ?? []).map((p) => p.registryType), ...(s.remotes?.length ? ["remote"] : [])])],
  status,
  serverJson: s,
  registryUpdatedAt: updatedAt,
  // Only used on first insert; the upsert below never overwrites it.
  firstSeenAt: publishedAt,
  // Until the popularity job adds stars and downloads: freshness and a verified domain, so no server shows 0.
  popularity: popularityScore({ stars: null, downloads: null, updatedAt, domainVerified: domainVerified(s.name) }),
  ...derive(s),
});
const entryRow = ({ server, _meta: { [META]: m } }: Entry) => toRow(server, m.status, new Date(m.updatedAt), new Date(m.publishedAt));

// Pulls the latest version of every server changed since the last finished run (all of them on the first run,
// or with `full`, which also re-derives titles and signals after those rules change).
export async function syncRegistry(db: Db, full = false) {
  const [last] = full ? [] : await db.select().from(syncRuns).where(isNotNull(syncRuns.finishedAt)).orderBy(desc(syncRuns.startedAt)).limit(1);
  const [run] = await db.insert(syncRuns).values({ startedAt: new Date() }).returning();
  let cursor: string | undefined;
  let count = 0;
  try {
    do {
      const url = new URL(API);
      url.searchParams.set("limit", "100");
      url.searchParams.set("version", "latest");
      // Overlap a minute so entries written during the last run are not missed.
      if (last) url.searchParams.set("updated_since", new Date(last.startedAt.getTime() - 60_000).toISOString());
      if (cursor) url.searchParams.set("cursor", cursor);
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`registry responded ${res.status}`);
      const page: { servers: Entry[]; metadata: { nextCursor?: string } } = await res.json();
      // One row per name: Postgres refuses to upsert the same row twice in one statement.
      const rows = [...new Map(page.servers.map((e) => [e.server.name, entryRow(e)])).values()];
      if (rows.length)
        await db
          .insert(items)
          .values(rows)
          .onConflictDoUpdate({
            target: items.name,
            set: {
              title: sql`excluded.title`,
              description: sql`excluded.description`,
              version: sql`excluded.version`,
              repoUrl: sql`excluded.repo_url`,
              websiteUrl: sql`excluded.website_url`,
              kinds: sql`excluded.kinds`,
              status: sql`excluded.status`,
              // Was waiting here for its name to be approved; now it is in the official registry.
              hiddenAt: sql`case when ${items.status} = 'pending' then null else ${items.hiddenAt} end`,
              serverJson: sql`excluded.server_json`,
              registryUpdatedAt: sql`excluded.registry_updated_at`,
              popularity: sql`case when ${items.popularityCheckedAt} is null then excluded.popularity else ${items.popularity} end`,
              ownerName: sql`excluded.owner_name`,
              ownerAvatar: sql`excluded.owner_avatar`,
              auth: sql`excluded.auth`,
              category: sql`case when ${items.categorySource} = 'manual' then ${items.category} else excluded.category end`,
              listed: sql`excluded.listed`,
              featured: sql`excluded.featured`,
              source: sql`excluded.source`,
              signals: sql`excluded.signals`,
              signalCount: sql`excluded.signal_count`,
              signalLevel: sql`excluded.signal_level`,
            },
          });
      count += rows.length;
      cursor = page.metadata.nextCursor;
    } while (cursor);
    await syncVendors(db);
    const added = await refreshAdded(db);
    const known = await syncKnown(db);
    await mergeCodeSignals(db); // the upsert rewrote signals from metadata alone
    await db.update(syncRuns).set({ finishedAt: new Date(), count }).where(eq(syncRuns.id, run.id));
    return { incremental: !!last, count, added, known };
  } catch (e) {
    await db.update(syncRuns).set({ count, error: String(e) }).where(eq(syncRuns.id, run.id));
    throw e;
  }
}

// New releases of the servers makers added here: the registry knows nothing of them, so npm and PyPI are asked once a day.
// A package that stopped naming the repository, or did not answer, keeps its last version.
export async function refreshAdded(db: Db) {
  const rows = await db.select({ name: items.name, version: items.version, repoUrl: items.repoUrl, status: items.status, json: items.serverJson }).from(items).where(eq(items.source, "user"));
  const updated: string[] = [];
  for (const r of rows) {
    const p = r.json?.packages?.[0];
    if (!r.json || !p || (p.registryType !== "npm" && p.registryType !== "pypi")) continue;
    const now = await lookUpPackage(p.registryType, p.identifier);
    if (!now || now.version === r.version || !now.repos.includes(repoKey(r.repoUrl))) continue;
    const { firstSeenAt: _f, category: _c, popularity: _p, ...row } = toRow({ ...r.json, version: now.version, packages: [{ ...p, version: now.version }] }, r.status, new Date(), new Date());
    await db.update(items).set(row).where(eq(items.name, r.name));
    await refreshCodeSignals(db, 1, r.name).catch((e) => console.error("code check failed", r.name, e));
    updated.push(r.name);
  }
  return { checked: rows.length, updated };
}

// Popular servers whose makers never published them to the registry (lib/known-servers.ts). A package that no longer belongs
// to the repository, or did not answer, keeps its last version. Never overwrites a row of the same name from elsewhere.
export async function syncKnown(db: Db) {
  const names = KNOWN.map(knownName);
  const have = new Map((await db.select({ name: items.name, source: items.source, status: items.status, category: items.category, json: items.serverJson }).from(items).where(or(eq(items.source, "known"), inArray(items.name, names)))).map((r) => [r.name, r]));
  // Published to the registry by its maker since, under any name: that entry takes over.
  const urls = KNOWN.flatMap((k) => [`https://github.com/${k.repo}`, `https://github.com/${k.repo}.git`].map((u) => u.toLowerCase()));
  const official = await db.select({ repoUrl: items.repoUrl }).from(items).where(and(eq(items.source, "official"), eq(items.status, "active"), inArray(sql`lower(${items.repoUrl})`, urls)));
  const published = new Set(official.map((r) => repoKey(r.repoUrl)));
  const wanted = KNOWN.filter((k) => !published.has(k.repo.toLowerCase()));

  const gone = [...have.values()].filter((r) => r.source === "known" && r.status === "active" && !wanted.some((k) => knownName(k) === r.name)).map((r) => r.name);
  if (gone.length) await db.update(items).set({ status: "deleted" }).where(inArray(items.name, gone));

  const updated: string[] = [];
  const skipped: string[] = [];
  const packages = await Promise.all(wanted.map(knownPackage).map((p) => p && lookUpPackage(p.type, p.id)));
  for (const [i, k] of wanted.entries()) {
    const name = knownName(k);
    const old = have.get(name);
    if (old && old.source !== "known") continue;
    const now = packages[i];
    if (knownPackage(k) && !(now && belongs(k, now.repos))) {
      skipped.push(name);
      continue;
    }
    const json = knownJson(k, now ? now.version : "remote");
    if (old?.status === "active" && old.category === k.category && isDeepStrictEqual(old.json, JSON.parse(JSON.stringify(json)))) continue;
    const repo = await lookUpRepo(...ownerRepo(k.repo));
    if (!repo) {
      skipped.push(name);
      continue;
    }
    const { firstSeenAt, popularity, ...derived } = toRow(json, "active", new Date(repo.pushed_at), new Date());
    const row = { ...derived, category: k.category, categorySource: "manual" };
    await db
      .insert(items)
      .values({ ...row, firstSeenAt, popularity, source: "known" })
      .onConflictDoUpdate({ target: items.name, setWhere: eq(items.source, "known"), set: row });
    await refreshCodeSignals(db, 1, name).catch((e) => console.error("code check failed", name, e));
    updated.push(name);
  }
  if (skipped.length) console.log("known servers without an answer", skipped.join(", "));
  return { checked: wanted.length, updated: updated.length, skipped: skipped.length, gone: gone.length };
}
const ownerRepo = (repo: string): [string, string] => {
  const at = repo.indexOf("/");
  return [repo.slice(0, at), repo.slice(at + 1)];
};

// Official servers the registry lacks (lib/vendors.ts). Never overwrites a registry row of the same name.
const ADDED = new Date("2026-12-06T00:00:00Z");
export async function syncVendors(db: Db) {
  const rows = VENDOR_SERVERS.map((s) => ({
    ...toRow(s, "active", ADDED, ADDED),
    source: "vendor",
  }));
  await db
    .insert(items)
    .values(rows)
    .onConflictDoUpdate({
      target: items.name,
      setWhere: sql`${items.source} = 'vendor'`,
      set: {
        title: sql`excluded.title`,
        description: sql`excluded.description`,
        version: sql`excluded.version`,
        repoUrl: sql`excluded.repo_url`,
        websiteUrl: sql`excluded.website_url`,
        kinds: sql`excluded.kinds`,
        serverJson: sql`excluded.server_json`,
        popularity: sql`case when ${items.popularityCheckedAt} is null then excluded.popularity else ${items.popularity} end`,
        auth: sql`excluded.auth`,
        listed: sql`excluded.listed`,
        featured: sql`excluded.featured`,
        signals: sql`excluded.signals`,
        signalCount: sql`excluded.signal_count`,
        signalLevel: sql`excluded.signal_level`,
      },
    });
}
