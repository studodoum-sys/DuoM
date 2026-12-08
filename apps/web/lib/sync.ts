import { mergeCodeSignals } from "./code-scan.ts";
import { domainVerified, popularityScore } from "./popularity-score.ts";
import { desc, eq, isNotNull, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { items, syncRuns } from "@/db/schema";
import type { ServerJson } from "./install-config";
import { derive } from "./derive";
import { VENDOR_SERVERS } from "./vendors";

const API = "https://registry.modelcontextprotocol.io/v0/servers";
const META = "io.modelcontextprotocol.registry/official";
type Entry = { server: ServerJson; _meta: Record<string, { status: string; updatedAt: string; publishedAt: string }> };

const toRow = ({ server: s, _meta }: Entry) => ({
  name: s.name,
  description: s.description ?? "",
  version: s.version,
  repoUrl: s.repository?.url ?? null,
  websiteUrl: s.websiteUrl ?? null,
  kinds: [...new Set([...(s.packages ?? []).map((p) => p.registryType), ...(s.remotes?.length ? ["remote"] : [])])],
  status: _meta[META].status,
  serverJson: s,
  registryUpdatedAt: new Date(_meta[META].updatedAt),
  // Only used on first insert; the upsert below never overwrites it.
  firstSeenAt: new Date(_meta[META].publishedAt),
  // Until the popularity job adds stars and downloads: freshness and a verified domain, so no server shows 0.
  popularity: popularityScore({ stars: null, downloads: null, updatedAt: new Date(_meta[META].updatedAt), domainVerified: domainVerified(s.name) }),
  ...derive(s),
});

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
      const rows = [...new Map(page.servers.map((e) => [e.server.name, toRow(e)])).values()];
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
    await mergeCodeSignals(db); // the upsert rewrote signals from metadata alone
    await db.update(syncRuns).set({ finishedAt: new Date(), count }).where(eq(syncRuns.id, run.id));
    return { incremental: !!last, count };
  } catch (e) {
    await db.update(syncRuns).set({ count, error: String(e) }).where(eq(syncRuns.id, run.id));
    throw e;
  }
}

// Official servers the registry lacks (lib/vendors.ts). Never overwrites a registry row of the same name.
const ADDED = new Date("2026-12-06T00:00:00Z");
async function syncVendors(db: Db) {
  const rows = VENDOR_SERVERS.map((s) => ({
    ...toRow({ server: s, _meta: { [META]: { status: "active", updatedAt: ADDED.toISOString(), publishedAt: ADDED.toISOString() } } }),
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
