import { createHash } from "node:crypto";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/db/client";
import { items } from "@/db/schema";
import { hasR2, putFile, r2Get } from "./file-store";
import { inSearch } from "./in-search";
import { within } from "./within";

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

// Server READMEs are most of the catalog's size, so they live in R2 next to the icons (no transfer fee, no database to
// wake) and the catalog keeps only the fetch date. Without R2 (local development): the catalog's readme_md column.
export const readmeFile = (name: string) => `readme-${createHash("sha256").update(name).digest("hex")}.md`;

// R2 that cannot be reached shows the catalog copy or none, never an error page.
async function loadMd(name: string, catalogCopy: string | null) {
  if (!hasR2) return catalogCopy;
  try {
    const body = await r2Get(readmeFile(name));
    return body ? new TextDecoder().decode(body) : catalogCopy;
  } catch (e) {
    console.error("readme not read", String(e));
    return catalogCopy;
  }
}

async function saveMd(catalog: Awaited<ReturnType<typeof getDb>>, name: string, md: string | null) {
  if (hasR2 && md !== null) await putFile(readmeFile(name), new TextEncoder().encode(md), "text/markdown; charset=utf-8");
  await catalog.update(items).set({ readmeMd: hasR2 ? null : md, readmeFetchedAt: new Date() }).where(eq(items.name, name));
}

// strict: throws when the answer is neither the file nor "not there", so a job can tell a refusal from a missing README.
const get = (url: string, strict = false) =>
  within(5500, fetch(url, { signal: AbortSignal.timeout(5000) }).then((r) => {
    if (strict && !r.ok && r.status !== 404) throw new Error(`${r.status}`);
    return r.ok ? r.text() : null;
  }).catch((e) => { if (strict) throw e; return null; }));
// README.md first (nearly every repo), then the other spellings at once: one request for most repos, two round trips at most.
async function fetchReadme(raw: string, strict = false) {
  const first = await get(raw + "README.md", strict);
  if (first !== null) return first.slice(0, MAX);
  const res = await Promise.all(["readme.md", "Readme.md", "README.MD", "README"].map((f) => get(raw + f, strict)));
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
// fetch, see the README and not one line. Never-fetched first, then copies older than a week (a month for the little-known
// ones). Call until remaining is 0. A big batch: finding what is due reads tens of thousands of rows.
export async function refreshReadmes(db: Awaited<ReturnType<typeof getDb>>, limit = 3000) {
  const due = and(eq(items.type, "mcp"), eq(items.status, "active"), isNull(items.hiddenAt), eq(items.listed, true), inSearch,
    sql`${items.repoUrl} like 'https://github.com/%'`,
    sql`(${items.readmeFetchedAt} is null or ${items.readmeFetchedAt} < now() - case when ${items.popularity} >= 20 then interval '7 days' else interval '30 days' end)`);
  const rows = await db.select({ name: items.name, repoUrl: items.repoUrl, readmeMd: items.readmeMd, serverJson: items.serverJson })
    .from(items).where(due).orderBy(sql`${items.readmeFetchedAt} nulls first`, asc(items.name)).limit(limit);
  let found = 0;
  let refused = 0;
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < rows.length && refused < 100) {
      const r = rows[i++];
      const base = readmeBase(r.repoUrl, (r.serverJson?.repository as { subfolder?: string } | undefined)?.subfolder);
      const md = base ? await fetchReadme(base.raw, true).catch(() => undefined) : null;
      // GitHub said "too many" or did not answer: not "no README", so the row stays due.
      if (md === undefined) { refused++; continue; }
      if (md) found++;
      // No README there: the old copy stays, and the date moves on so the row waits its turn either way.
      if (md || !hasR2) await saveMd(db, r.name, md ?? r.readmeMd);
      else await db.update(items).set({ readmeFetchedAt: new Date() }).where(eq(items.name, r.name));
    }
  }));
  const [{ remaining }] = await db.select({ remaining: sql<number>`count(*)::int` }).from(items).where(due);
  return { processed: i, found, refused, remaining, ...(refused >= 100 ? { stopped: "GitHub refused 100 READMEs; the rest waits for the next run" } : {}) };
}
