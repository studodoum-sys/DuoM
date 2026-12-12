import { and, asc, eq, gte, isNull, lt, or, sql } from "drizzle-orm";
import { after } from "next/server";
import { Pool } from "pg";
import { getDb } from "@/db/client";
import { items } from "@/db/schema";

const DAY = 86_400_000;
const MAX = 200_000; // characters kept; longer READMEs are cut

// owner/repo[/subfolder] for GitHub repositories, else null (README support for other hosts later).
export function readmeBase(repoUrl: string | null, subfolder?: string) {
  const m = repoUrl?.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i);
  if (!m) return null;
  const sub = (subfolder ?? "").replace(/^\/+|\/+$/g, "");
  if (sub.split("/").some((p) => p === ".." || p === ".")) return null;
  const path = sub ? `${sub}/` : "";
  return {
    raw: `https://raw.githubusercontent.com/${m[1]}/${m[2]}/HEAD/${path}`,
    blob: `https://github.com/${m[1]}/${m[2]}/blob/HEAD/${path}`,
  };
}

// Server READMEs are most of the catalog's size, so with README_DATABASE_URL set they live in a second free Neon project
// and the catalog keeps only the fetch date. Unset (local development): the catalog's readme_md column, as before.
const g = globalThis as unknown as { duomReadmes?: Promise<Pool> };
function readmeDb() {
  const url = process.env.README_DATABASE_URL;
  if (!url) return null;
  return (g.duomReadmes ??= (async () => {
    const pool = new Pool({ connectionString: url, max: 5 });
    await pool.query("create table if not exists readmes (name text primary key, md text not null)");
    return pool;
  })().catch((e) => {
    g.duomReadmes = undefined; // retry on the next call instead of keeping the failure
    throw e;
  }));
}

// The stored copy: the README database first, then the catalog column (rows not yet moved). A README database that
// cannot be reached shows the catalog copy or none, never an error page.
async function loadMd(name: string, catalogCopy: string | null) {
  const db = readmeDb();
  if (!db) return catalogCopy;
  try {
    const r = await (await db).query<{ md: string }>("select md from readmes where name = $1", [name]);
    return r.rows[0]?.md ?? catalogCopy;
  } catch {
    return catalogCopy;
  }
}

async function saveMd(catalog: Awaited<ReturnType<typeof getDb>>, name: string, md: string | null) {
  const db = readmeDb();
  if (!db) return catalog.update(items).set({ readmeMd: md, readmeFetchedAt: new Date() }).where(eq(items.name, name));
  const pool = await db;
  if (md === null) await pool.query("delete from readmes where name = $1", [name]);
  else await pool.query("insert into readmes (name, md) values ($1, $2) on conflict (name) do update set md = excluded.md", [name, md]);
  await catalog.update(items).set({ readmeMd: null, readmeFetchedAt: new Date() }).where(eq(items.name, name));
}

const get = (url: string) => fetch(url, { signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.text() : null), () => null);
// README.md first (nearly every repo), then the other spellings at once: one request for most repos, two round trips at most.
async function fetchReadme(raw: string) {
  const first = await get(raw + "README.md");
  if (first !== null) return first.slice(0, MAX);
  const res = await Promise.all(["readme.md", "Readme.md", "README.MD", "README"].map((f) => get(raw + f)));
  return res.find((t) => t !== null)?.slice(0, MAX) ?? null;
}

// README for the detail page: cached in the DB for a day. A stale copy is shown at once and refreshed after the response;
// only an item seen for the first time waits for GitHub.
export async function getReadme(s: { name: string; repoUrl: string | null; readmeMd: string | null; readmeFetchedAt: Date | null; subfolder?: string }, refreshIt = true) {
  const stored = s.readmeFetchedAt ? await loadMd(s.name, s.readmeMd) : s.readmeMd;
  if (!refreshIt || (s.readmeFetchedAt && Date.now() - s.readmeFetchedAt.getTime() < DAY)) return stored;
  const base = readmeBase(s.repoUrl, s.subfolder);
  if (!base) return null;
  const refresh = async () => {
    const md = await fetchReadme(base.raw);
    // A failed fetch keeps the old copy; the next view retries.
    if (md === null && stored) return stored;
    await saveMd(await getDb(), s.name, md);
    return md;
  };
  if (!s.readmeFetchedAt) return refresh();
  after(() => refresh().catch(() => {}));
  return stored;
}

// Daily job (GitHub Actions, not Vercel): READMEs for the server pages in the sitemap, so crawlers, who never trigger a
// fetch, see the README and not one line. Never-fetched first, then copies older than a week. Call until remaining is 0.
export async function refreshReadmes(db: Awaited<ReturnType<typeof getDb>>, limit = 500) {
  const due = and(eq(items.type, "mcp"), eq(items.status, "active"), isNull(items.hiddenAt), eq(items.listed, true), gte(items.popularity, 20),
    sql`${items.repoUrl} like 'https://github.com/%'`, or(isNull(items.readmeFetchedAt), lt(items.readmeFetchedAt, new Date(Date.now() - 7 * DAY))));
  const rows = await db.select({ name: items.name, repoUrl: items.repoUrl, readmeMd: items.readmeMd, serverJson: items.serverJson })
    .from(items).where(due).orderBy(sql`${items.readmeFetchedAt} nulls first`, asc(items.name)).limit(limit);
  let found = 0;
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < rows.length) {
      const r = rows[i++];
      const base = readmeBase(r.repoUrl, (r.serverJson?.repository as { subfolder?: string } | undefined)?.subfolder);
      const md = base ? await fetchReadme(base.raw) : null;
      if (md) found++;
      // A failed fetch keeps the old copy; the date moves on so the row waits a week either way.
      if (md || !readmeDb()) await saveMd(db, r.name, md ?? r.readmeMd);
      else await db.update(items).set({ readmeFetchedAt: new Date() }).where(eq(items.name, r.name));
    }
  }));
  const [{ remaining }] = await db.select({ remaining: sql<number>`count(*)::int` }).from(items).where(due);
  return { processed: rows.length, found, remaining };
}
