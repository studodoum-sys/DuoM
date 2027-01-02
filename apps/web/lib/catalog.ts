import { createHash } from "node:crypto";
import { and, arrayContains, asc, count, desc, eq, getTableColumns, inArray, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { z } from "zod";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getDb, type Db } from "@/db/client";
import { getFile, putFile } from "./file-store";
import { FIXED_FILE, FixedFile, fixedRows } from "./fixed";
import { requiredSkills } from "./skill-needs";
import { inSearch } from "./in-search";
import { packed } from "./packed";
import { relatedServers } from "./related";
import { shelfNames, shelvesOf } from "./skill-shelves";
import { OG_IMAGE } from "./site";
import { DEFAULT_LOCALE, fmt, hasLocale, localePath } from "./i18n/config";
import { getDict } from "./i18n";
import { inLang } from "./translate-page";
import { ITEM_TYPES, items, translations, type ItemType } from "@/db/schema";
import { itemHref, RUNS, type ListParams } from "./catalog-params";
import { bundleFiles, installOptions, runsIn } from "./install-config";
import { TESTY_SQL } from "./derive";
import { koName, koTitle } from "./ko-names";
import { firstPicks, likePatterns, saysNothing, searchPhrase, searchWords, TITLE_LEAD } from "./search-words";
import { pickTopic, type Topic, TOPICS, topicsOf, wordPattern } from "./topics";
import { ruleInstall, skillInstall } from "./item-install";
import { CATEGORIES } from "./categories";
import { isCurrent } from "./code-scan";
import { releaseVersion } from "./latest";
import { peek } from "./skill-peek";
import { safetyAnswer } from "./safety-answer";
import { claudeApp } from "./claude-app";
import { CONNECTOR_GOALS } from "./connector-start";
import { GOALS } from "./start";
import { SKILL_GOALS } from "./skill-start";
import { TOOLS } from "./videos";

export const PAGE_SIZE = 30;

// Most registry names start with io.github., so "github" would match nearly everything: the prefix is left out.
const searchName = sql`regexp_replace(${items.name}, '^io[.]github[.]', '')`;
// Same expression as the items_search_trgm index, so substring search uses it.
const searchText = sql`(${items.title} || ' ' || ${searchName} || ' ' || ${items.description})`;
const likeOf = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

// Every word must be there, in any order. A word not in Latin letters is also looked for in the translated descriptions
// (documents, stored as "doc:...", are left out). As an array, those names are found first and both halves use an index: with "in (select ...)"
// a Korean search read all 110,000 rows and took 10 to 18 seconds.
const matches = (q: string) =>
  and(
    ...searchWords(q).map(({ text, english }) =>
      or(
        // The word itself too: some servers are described in Korean, Japanese or Chinese only.
        ...[english, text].flatMap((w) => (w ? likePatterns(w) : [])).map((like) => sql`${searchText} ILIKE ${like}`),
        /[^\x00-\x7f]/.test(text)
          ? sql`${items.name} = any(array(select ${translations.name} from ${translations} where ${translations.name} not like 'doc:%' and ${translations.text} ILIKE ${likeOf(text)}))`
          : undefined,
      ),
    ),
  );

function where(p: ListParams) {
  const run = RUNS.find((r) => r.id === p.run);
  return and(
    eq(items.status, "active"),
    isNull(items.hiddenAt),
    p.type === "all" ? undefined : eq(items.type, p.type as ItemType),
    // The quality bar keeps browsing clean; a search looks through everything (a remote server with no public repo is still findable).
    // A search still hides test-looking entries ("Enrich Probe (test entry)") unless "show all" is on.
    p.all ? undefined : p.q ? sql`not (lower(${items.name} || ' ' || coalesce(${items.title}, '')) ~ ${TESTY_SQL})` : eq(items.listed, true),
    p.q ? or(matches(p.q), inArray(items.name, firstPicks(p.q))) : undefined,
    run ? arrayContains(items.kinds, [run.raw]) : undefined,
    p.cat ? eq(items.category, p.cat) : undefined,
    p.by ? eq(items.ownerName, p.by) : undefined,
  );
}

// One repo, many servers (Babylon.js publishes 7 from one repo): they share its stars, tie on popularity and used to fill
// the top of the list side by side. A repo's third MCP server onward drops 20 points in the popular order only; nothing is hidden.
const REPO = sql`case when ${items.type} = 'mcp' and ${items.repoUrl} is not null then lower(regexp_replace(${items.repoUrl}, '(\\.git)?/*$', '')) else ${items.name} end`;
// Stored by rankRepos() (saveLists, the daily job), so a list reads it in index order instead of ranking every row.
// shortcut: ranked across the whole catalog, not within a filtered list, and a server hidden mid-day keeps its siblings' scores until the next run.
async function rankRepos(db: Db) {
  // Rewrites tens of thousands of rows after a big job: past the database's 2-minute default (it timed out on 2026-12-19).
  await db.transaction(async (tx) => {
    await tx.execute(sql`set local statement_timeout = '10min'`);
    await tx.execute(sql`update ${items} set list_score = r.s from (
      select name, case when row_number() over (partition by ${REPO} order by ${items.popularity} desc, ${items.name}) > 2 then ${items.popularity} - 20 else ${items.popularity} end s
      from ${items} where ${items.status} = 'active' and ${items.hiddenAt} is null and ${items.listed}) r
      where ${items.name} = r.name and ${items.listScore} is distinct from r.s`);
  });
}
const REPO_DEMOTED = sql`coalesce(${items.listScore}, ${items.popularity}) desc`;

// Name last: rows that tie (many skills share a date or a popularity of 0) keep one order, so
// infinite scroll pages neither repeat nor skip rows.
const ORDER: Record<string, SQL[]> = {
  popular: [REPO_DEMOTED, desc(items.popularity), desc(items.featured), desc(items.registryUpdatedAt), asc(items.name)],
  updated: [desc(items.registryUpdatedAt), asc(items.name)],
  new: [desc(items.firstSeenAt), asc(items.name)],
};

// With a query, how well the title fits adds points to the popularity (0 to 100): the company's own MCP server always first ("notion" listed a stranger's
// server with 6 stars first), then the exact title, titles that start with it, it anywhere in the title or name, and description-only matches.
// As fixed steps instead of points, "blender" listed five servers with at most 41 stars before MCP for Blender (41,000). The other two sorts keep the steps.
const subject = sql`regexp_replace(${items.title}, ${TITLE_LEAD}, '', 'i')`;
const order = (p: ListParams) => {
  if (!p.q) return ORDER[p.sort];
  const q = searchPhrase(p.q);
  const starts = likeOf(q).slice(1);
  const fit = sql`case when ${items.featured} and ${items.type} = 'mcp' and ${items.title} ILIKE ${starts} then 200
      when lower(${subject}) = lower(${q}) then 40
      when ${items.title} ILIKE ${starts} or ${subject} ILIKE ${starts} then 30
      when ${items.title} ILIKE ${likeOf(q)} or ${searchName} ILIKE ${likeOf(q)} then 20 else 0 end`;
  if (p.sort !== "popular") return [sql`${fit} desc`, ...ORDER[p.sort]];
  // A pick with a high risk signal is not put first.
  const picks = firstPicks(p.q).map((name, i) => sql`when ${items.name} = ${name} and ${items.signalLevel} is distinct from 'high' then ${i}`);
  return [...(picks.length ? [sql`case ${sql.join(picks, sql` `)} else ${picks.length} end`] : []), sql`${fit} + coalesce(${items.listScore}, ${items.popularity}) desc`, ...ORDER.popular];
};

// List and count change only when a job runs (sync, icons, popularity, content import), and counting tens of
// thousands of rows is the slow part of a click, so both are cached. Jobs call revalidateCatalog().
export const CATALOG_TAG = "catalog";

// Columns a catalog card shows.
const CARD = {
    name: items.name,
    type: items.type,
    title: items.title,
    description: items.description,
    ownerName: items.ownerName,
    icon: items.icon,
    kinds: items.kinds,
    listed: items.listed,
    auth: items.auth,
    signalCount: items.signalCount,
    signalLevel: items.signalLevel,
    codeRead: items.codeRead,
    updatedAt: items.registryUpdatedAt,
    firstSeenAt: items.firstSeenAt,
    stars: items.stars,
    weeklyDownloads: items.weeklyDownloads,
    scoredDownloads: items.scoredDownloads,
    installs: items.installs,
    duomInstalls: items.duomInstalls,
    popularity: items.popularity,
    category: items.category,
    featured: items.featured,
};

// Sorting whole cards is slow (every row is read from the table), so lists pick the names first, from the small
// items_list_index, and read the cards of those names only.
async function cardsOf(db: Db, names: string[]) {
  if (!names.length) return [];
  const found = new Map((await db.select(CARD).from(items).where(and(inArray(items.name, names), isNull(items.hiddenAt)))).map((r) => [r.name, r]));
  return names.flatMap((n) => found.get(n) ?? []);
}

// What pages would otherwise work out from every row: the counts, each topic's servers and the checked list. On the free database server
// that took 1 to 58 seconds, and every new server instance starts with an empty cache, so visitors waited for it. The daily
// `lists` job (scripts/job.ts) saves it as one file; only names and counts, so the cards themselves are always read fresh.
const LISTS_FILE = "catalog-lists.json";
const PICKED = z.object({ names: z.array(z.string()), total: z.number(), official: z.number(), high: z.number() });
const LISTS = z.object({
  counts: z.array(z.object({ type: z.string(), category: z.string(), level: z.string().nullable(), n: z.number() })),
  topics: z.record(z.string(), PICKED),
  checked: z.array(z.object({ category: z.string(), servers: z.array(z.object({ name: z.string(), version: z.string() })) })),
  skills: z.object({
    popular: z.array(z.string()),
    makers: z.array(z.object({ id: z.string(), name: z.string(), count: z.number(), icon: z.string().nullable() })),
    chips: z.array(z.object({ id: z.string(), total: z.number() })),
    cats: z.array(z.object({ id: z.string(), total: z.number(), rows: z.array(z.string()) })),
    top: z.array(z.string()),
  }).optional(), // not in a file written before 2026-12-27
});
type Lists = z.infer<typeof LISTS>;

// null: no file, or it could not be read. The page then works its own part out, as before the file existed.
async function savedLists(): Promise<Lists | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  try {
    const file = await getFile(LISTS_FILE);
    if (file) {
      const lists = LISTS.parse(JSON.parse(new TextDecoder().decode(file)));
      cacheLife("days");
      return lists;
    }
  } catch (e) {
    console.error("catalog lists not read", String(e));
  }
  cacheLife("minutes");
  return null;
}

export async function saveLists(db: Db) {
  await rankRepos(db);
  const topics = await pickedTopics(db, TOPICS);
  const checked = await pickedChecked(db);
  if (!checked.length) throw new Error("no checked servers: npm and PyPI did not answer"); // the file of the day before stays
  const lists: Lists = { counts: await countsOf(db), topics, checked, skills: shelfNames(await skillRows(db)) };
  await putFile(LISTS_FILE, new TextEncoder().encode(JSON.stringify(lists)), "application/json");
  const pages = await sitemapQuery(db);
  await putFile(SITEMAP_FILE, new TextEncoder().encode(JSON.stringify(pages)), "application/json");
  return { counts: lists.counts.length, pages: pages.length, topics: Object.keys(topics).length, checked: checked.reduce((a, c) => a + c.servers.length, 0) };
}

// "Similar servers": 4,096 small files by the name's hash, so a page reads about 12 KB and not all 50 MB. With what the short list
// shows (name, title, icon, owner): read from the database for every page, it was a tenth of what that may send.
const relatedFile = (name: string) => `related-${createHash("sha256").update(name).digest("hex").slice(0, 3)}.json`;
const SIMILAR = z.tuple([z.string(), z.string(), z.string().nullable(), z.string()]);
const RELATED = z.record(z.string(), z.array(SIMILAR));

// The `related` job, twice a week: it reads the words of every listed server (about 15 MB of the database's monthly traffic).
export async function saveRelated(db: Db) {
  const rows = await db
    .select({
      name: items.name, title: items.title, description: items.description, ownerName: items.ownerName, icon: items.icon, popularity: items.popularity,
      // A server with a high risk signal keeps its own page, but is not suggested to someone reading about another one.
      offered: sql<boolean>`${inSearch} and ${items.signalLevel} is distinct from 'high'`,
    })
    .from(items)
    .where(where({ q: "", type: "mcp", run: "", cat: "", sort: "popular", all: false }));
  const files = new Map<string, z.infer<typeof RELATED>>();
  const related = relatedServers(rows);
  const cards = new Map(rows.map((r): [string, z.infer<typeof SIMILAR>[]] => [r.name, [[r.name, r.title, r.icon, r.ownerName]]]));
  for (const [name, names] of related) files.set(relatedFile(name), { ...files.get(relatedFile(name)), [name]: names.flatMap((n) => cards.get(n) ?? []) });
  const waiting = [...files];
  await Promise.all(Array.from({ length: 16 }, async () => {
    for (let f = waiting.pop(); f; f = waiting.pop()) await putFile(f[0], new TextEncoder().encode(JSON.stringify(f[1])), "application/json");
  }));
  return { servers: rows.length, related: related.size, files: files.size };
}

export async function relatedTo(name: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const file = await getFile(relatedFile(name));
  const cards = file ? RELATED.parse(JSON.parse(new TextDecoder().decode(file)))[name] : undefined;
  if (!cards?.length) return [];
  const db = await getDb();
  // The file is up to four days old. Asked are the ones that may not be shown any more, which is nearly always none.
  const { rows: gone } = await db.execute<{ name: string }>(
    sql`select n as name from unnest(array[${sql.join(cards.map(([n]) => sql`${n}`), sql`, `)}]::text[]) n where not exists (select 1 from ${items} where ${items.name} = n and ${items.hiddenAt} is null and ${items.signalLevel} is distinct from 'high')`,
  );
  return cards.filter(([n]) => !gone.some((g) => g.name === n)).map(([name, title, icon, ownerName]) => ({ name, title, icon, ownerName }));
}

const countsOf = (db: Db) =>
  db
    .select({ type: items.type, category: items.category, level: items.signalLevel, n: count() })
    .from(items)
    .where(where({ q: "", type: "all", run: "", cat: "", sort: "popular", all: false }))
    .groupBy(items.type, items.category, items.signalLevel);

// "mcp" fits every server: reading them all took over 20 seconds, and the popular list is the answer. Among skills it does narrow ("mcp-builder").
const asked = (p: ListParams): ListParams => (p.q && (p.type === "mcp" || p.type === "all") && saysNothing(p.q) ? { ...p, q: "", type: "mcp" } : p);

// spread: the skills tab shows every maker's most popular skill, then every maker's second, and so on. One repo holds the
// top 15 places by popularity, so the plain order was one face repeated. The API keeps the plain order.
export async function listServers(params: ListParams, page: number, spread = false) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days"); // jobs call revalidateCatalog() when the data changes, so a long life only saves database wake-ups
  const p = asked(params);
  const db = await getDb();
  const names = await db
    .select({ name: items.name })
    .from(items)
    .where(where(p))
    .orderBy(...(spread && p.type === "skill" && !p.q && p.sort === "popular" ? [sql`row_number() over (partition by lower(${items.ownerName}) order by ${sql.join(ORDER.popular, sql`, `)})`] : []), ...order(p))
    .limit(PAGE_SIZE + 1)
    .offset(page * PAGE_SIZE);
  return { rows: await cardsOf(db, names.slice(0, PAGE_SIZE).map((r) => r.name)), hasMore: names.length > PAGE_SIZE };
}
export type CardRow = Awaited<ReturnType<typeof listServers>>["rows"][number];

// Every listed skill, most popular first: what the shelves on the skills tab are picked from.
const skillRows = (db: Db) =>
  db
    .select({ name: items.name, ownerName: items.ownerName, icon: items.icon, category: items.category, featured: items.featured })
    .from(items)
    .where(where({ q: "", type: "skill", run: "", cat: "", sort: "popular", all: false }))
    .orderBy(...ORDER.popular);

export async function skillShelves() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const db = await getDb();
  const saved = (await savedLists())?.skills ?? shelfNames(await skillRows(db));
  return shelvesOf(saved, await cardsOf(db, [...saved.popular, ...saved.cats.flatMap((c) => c.rows)]));
}

// The most popular skill of each maker, for the home page.
export async function topSkills() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const db = await getDb();
  return cardsOf(db, ((await savedLists())?.skills ?? shelfNames(await skillRows(db))).top);
}

// The first lines of these skills' own files, in the reader's language when the page already has a translation.
export async function skillPeeks(names: string[], lang: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const db = await getDb();
  const rows = await db
    .select({ name: items.name, md: sql<string | null>`left(coalesce(${translations.text}, ${items.readmeMd}), 2400)` })
    .from(items)
    .leftJoin(translations, and(eq(translations.name, sql`'doc:' || ${items.name}`), eq(translations.lang, lang)))
    .where(inArray(items.name, names));
  return Object.fromEntries(rows.map((r) => [r.name, peek(r.md ?? "")]));
}

// The servers offered on /check. Some carry a signal, so a first try is not only empty results.
const CHECK_PICKS = ["io.github.microsoft/playwright-mcp", "io.github.github/github-mcp-server", "com.slack/mcp", "com.notion/mcp", "com.figma.mcp/mcp", "app.linear/linear", "io.github.getsentry/sentry-mcp", "com.supabase/mcp", "com.stripe/mcp"];
export const checkPicks = () => picksOf(CHECK_PICKS);
// Offered in My servers: what people new to AI tools connect first and can watch, so with an npm or PyPI package. No Notion or Google
// Workspace: the ones with a package are not the makers' own, and someone with the official connector would pick the wrong one.
export const WATCH_PICKS = ["io.github.modelcontextprotocol/server-filesystem", "io.github.microsoft/playwright-mcp", "io.github.ahujasid/mcp-for-blender", "io.github.haris-musa/excel-mcp-server", "io.github.MarkusPfundstein/mcp-obsidian", "io.github.upstash/context7", "com.supabase/mcp", "io.github.GLips/Figma-Context-MCP", "io.github.ChromeDevTools/chrome-devtools-mcp"];
export const watchPicks = () => picksOf(WATCH_PICKS);

async function picksOf(names: string[]) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  return (await cardsOf(await getDb(), names)).map((r) => ({ name: r.name, title: r.title, icon: r.icon }));
}

// A topic page (/topics/<slug>): the listed MCP servers whose title or short name has the topic's words, official ones
// first, then by popularity. Counts are of every match; the rows are the first few, one per maker.
export async function topicServers(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const topic = TOPICS.find((t) => t.slug === slug);
  if (!topic) return { rows: [], total: 0, official: 0, high: 0 };
  const db = await getDb();
  const { names, ...counts } = (await savedLists())?.topics[slug] ?? (await pickedTopics(db, [topic]))[slug];
  return { rows: await cardsOf(db, names), ...counts };
}

// One pass over the list for all of them: a pass is seconds of the database's small CPU.
async function pickedTopics(db: Db, topics: Topic[]): Promise<Lists["topics"]> {
  const text = sql`lower(${items.title} || ' / ' || translate(regexp_replace(${items.name}, '^.*/', ''), '._-', '   '))`;
  const rows = await db
    .select({ name: items.name, title: items.title, ownerName: items.ownerName, featured: items.featured, signalLevel: items.signalLevel })
    .from(items)
    .where(and(where({ q: "", type: "mcp", run: "", cat: "", sort: "popular", all: false }), sql`${text} ~ ${wordPattern(topics.map((t) => t.words).join("|"))}`))
    .orderBy(desc(items.featured), ...ORDER.popular);
  const found = rows.map((r) => ({ ...r, topics: topicsOf(r.name, r.title) }));
  return Object.fromEntries(topics.map((t) => {
    const mine = found.filter((r) => r.topics.includes(t));
    return [t.slug, { names: pickTopic(mine).map((r) => r.name), total: mine.length, official: mine.filter((r) => r.featured).length, high: mine.filter((r) => r.signalLevel === "high").length }];
  }));
}

// The DuoM-checked list (/checked): per category, the most popular listed MCP servers with no risk signal, whose
// package code DuoM read, whose direct dependencies were looked up for this version, and whose registry version is the package's newest release. One per maker, at most 10.
export const CHECKED_MAX = 10;
const FIRST_PACKAGE = z.tuple([z.object({ registryType: z.enum(["npm", "pypi"]), identifier: z.string(), version: z.string() })]).rest(z.unknown());
export async function checkedServers() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const db = await getDb();
  const picked = (await savedLists())?.checked ?? (await pickedChecked(db));
  const cards = new Map((await cardsOf(db, picked.flatMap((c) => c.servers.map((s) => s.name)))).map((r) => [r.name, r]));
  return picked
    .map((c) => ({ category: c.category, servers: c.servers.flatMap((s) => { const card = cards.get(s.name); return card?.signalCount === 0 ? [{ ...card, version: s.version }] : []; }) }))
    .filter((c) => c.servers.length);
}

// /fixed: the servers fixed in the last 30 days (lib/fixed.ts). The file is read every hour, the cards when the catalog changed.
async function fixedFile() {
  "use cache";
  try {
    const file = await getFile(FIXED_FILE);
    cacheLife("hours");
    return file && FixedFile.parse(JSON.parse(new TextDecoder().decode(file)));
  } catch (e) {
    console.error("fixed servers not read", String(e));
    cacheLife("minutes");
    return null;
  }
}
async function listedCards(names: string[]) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  return (await cardsOf(await getDb(), names)).filter((c) => c.type === "mcp" && c.listed);
}
export async function fixedServers() {
  const file = await fixedFile();
  if (!file) return null;
  const cards = new Map((await listedCards([...new Set(Object.keys(file.to).flatMap((k) => file.names[k] ?? []))].sort())).map((c) => [c.name, c]));
  const rows = fixedRows(file, new Map([...cards].map(([n, c]) => [n, c.popularity])), Date.now());
  return !rows.week.length && file.failed ? null : { ...rows, cards }; // "none this week" only when npm, PyPI and OSV answered
}

// The cards of /start and /connectors (lib/start.ts, lib/connector-start.ts) or /skills (lib/skill-start.ts), in no order.
export async function startCards(type: "mcp" | "skill") {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  return (await cardsOf(await getDb(), (type === "mcp" ? [...GOALS, ...CONNECTOR_GOALS] : SKILL_GOALS).flatMap((g) => g.picks.map((p) => p.name)))).filter((c) => c.type === type);
}

export async function videoCards() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  return cardsOf(await getDb(), Object.keys(TOOLS));
}

async function pickedChecked(db: Db): Promise<Lists["checked"]> {
  const rows = await db
    .select({ name: items.name, category: items.category, ownerName: items.ownerName, title: items.title, packages: sql<unknown>`${items.serverJson}->'packages'` })
    .from(items)
    .where(and(where({ q: "", type: "mcp", run: "", cat: "", sort: "popular", all: false }), eq(items.signalCount, 0), eq(items.codeRead, true), sql`${items.deps} is not null and ${items.depsVersion} = ${items.version}`))
    .orderBy(...ORDER.popular)
    .limit(4000);
  const pkg = (p: unknown) => {
    const r = FIRST_PACKAGE.safeParse(p);
    return r.success ? { type: r.data[0].registryType, id: r.data[0].identifier, version: r.data[0].version } : null;
  };
  // A few spares per category: some fail the version check.
  const picked = await Promise.all(
    CATEGORIES.map(async (c) => {
      const tried = pickTopic(rows.filter((r) => r.category === c.id), CHECKED_MAX * 2);
      const ok = await Promise.all(tried.map(async (r) => {
        const p = pkg(r.packages);
        return p && isCurrent(p.version, await releaseVersion(p.type, p.id)) ? { name: r.name, version: p.version } : null;
      }));
      return { category: c.id, servers: ok.flatMap((x) => (x ? [x] : [])).slice(0, CHECKED_MAX) };
    }),
  );
  return picked.filter((c) => c.servers.length);
}

// Other skills by the same maker, most popular first, for the skill page.
export async function makerSkills(owner: string, exclude: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const db = await getDb();
  return db
    .select({ name: items.name, type: items.type, title: items.title, description: items.description, icon: items.icon }) // all the list shows: whole cards were twice as much
    .from(items)
    .where(and(where({ q: "", type: "skill", run: "", cat: "", sort: "popular", all: false, by: owner }), ne(items.name, exclude)))
    .orderBy(...ORDER.popular)
    .limit(5);
}

export async function countServers(params: ListParams) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days"); // jobs call revalidateCatalog() when the data changes, so a long life only saves database wake-ups
  const p = asked(params);
  // Plain tabs and categories come from the day's file; a search or another filter is counted here.
  const lists = p.q || p.run || p.by || p.all ? null : await savedLists();
  if (lists) return lists.counts.filter((c) => (p.type === "all" || c.type === p.type) && (!p.cat || c.category === p.cat)).reduce((a, c) => a + c.n, 0);
  const db = await getDb();
  const [{ n }] = await db.select({ n: count() }).from(items).where(where(p));
  return n;
}

// What pages and the API need of an item. The free database may send 5 GB a month and robots open tens of thousands of item
// pages a day, so the columns only the jobs use stay out (each costs its name on every answer too).
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- named only to leave them out
const { iconHash, iconCheckedAt, ownerAvatar, categorySource, hiddenAt, listScore, depsCheckedAt, ...ITEM } = getTableColumns(items);

// React cache: generateMetadata and the page ask for the same item in one request; the database is read once.
// Not "use cache": the README refresh writes readmeFetchedAt to the row, and a stale cached row would refetch on every view.
// "deleted": its maker withdrew it from the official registry, so no page and no connection details here either. It comes
// back by itself when it is published again.
export const getItem = cache(async (name: string) => {
  const db = await getDb();
  const [found] = await db.select({ row: packed(ITEM) }).from(items).where(and(eq(items.name, name), isNull(items.hiddenAt), ne(items.status, "deleted")));
  return found?.row;
});

// What a README badge says. Asked for as often as whole pages, so it reads a tenth of what they do.
export async function badgeOf(name: string) {
  const db = await getDb();
  const [row] = await db
    .select({
      type: items.type, kinds: items.kinds, version: items.version, codeCheckedVersion: items.codeCheckedVersion, codeRead: items.codeRead,
      signalCount: items.signalCount, signalLevel: items.signalLevel, allSignals: sql<number>`jsonb_array_length(${items.signals})`,
    })
    .from(items)
    .where(and(eq(items.name, name), isNull(items.hiddenAt), eq(items.status, "active")));
  if (!row) return null;
  // An MCP server whose package code was not read for its current version yet (remote-only servers have none to read).
  const pending = row.type === "mcp" && !row.kinds.every((k) => k === "remote") && row.codeCheckedVersion !== row.version;
  return { signalCount: row.signalCount, signalLevel: row.signalLevel, infoCount: row.allSignals - row.signalCount, pending, unread: row.type === "mcp" && !row.codeRead };
}

// Title and description of an item page, for search engines and link previews.
export async function itemMeta(name: string, lang: string) {
  await connection(); // Next draws the page's frame once more after a first visit: without this it read the item again for its title
  const s = await getItem(name);
  // Here and not only in the page: crawlers get the metadata before the first byte, so this answers them with a real 404.
  // The page's own notFound() comes after streaming started, when the status is already 200.
  if (!s || (s.type !== "mcp" && s.status !== "active")) notFound();
  const path = itemPath(s.name, s.type);
  const l = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const m = getDict(l).meta;
  // Worded for what people search ("blender mcp safe", "playwright mcp 설치"): a server's result starts with what the check found.
  const [{ description: about }] = await inLang([s], l, false); // stored translation only, no new work for a crawler
  const cut = about.length > 110 ? `${about.slice(0, 109).trimEnd()}…` : about.trim();
  const clip = /[.!?。！？…]$/.test(cut) ? cut : `${cut}${l === "ja" || l === "zh" ? "。" : "."}`; // registry text often has no full stop
  const official = s.featured ? (s.type === "skill" ? m.officialSkill : m.officialServer) : "";
  let title = s.title;
  let description = about;
  if (s.type === "mcp" && s.serverJson) {
    // Only the tools its install panel covers: a file opens in Claude Desktop alone, and some servers have no steps yet.
    const options = installOptions(s.serverJson);
    const way = claudeApp(s.serverJson, s.title)?.way;
    const app = way && way !== "desktop" ? `${getDict(l).install.app}, ` : ""; // on the web and phone too, not only a computer
    const [first, all] = options.length ? ["Claude Code, Cursor", `${app}Claude Code, Cursor, ${options.some((o) => runsIn("antigravity", o.launch)) ? "Antigravity, " : ""}VS Code`] : bundleFiles(s.serverJson).length ? ["Claude Desktop", "Claude Desktop"] : [];
    // People search "<name> mcp"; about half of the servers leave the word out of their own name.
    const ko = l === "ko" && koName(s.name, s.title);
    title = ko ? koTitle(ko, s.title, !!first) : fmt(m.mcpTitle, { title: /mcp/i.test(s.title) ? s.title : `${s.title} MCP`, install: first ? fmt(m.mcpTitleInstall, { tools: first }) : "" });
    description = `${safetyAnswer(s, getDict(l).safe, l).found} ${clip} ${official}${all ? fmt(m.mcpDesc, { tools: all }) : ""}`.trim();
  } else if (s.type === "skill") {
    title = fmt(m.skillTitle, { title: s.title });
    description = `${clip} ${fmt(m.skillDesc, { official, signals: s.signalCount ? fmt(m.itemSignals, { n: s.signalCount }) : m.itemNoSignals })}`;
  }
  // openGraph is replaced, not merged, by a page: the share picture is repeated here.
  return {
    title,
    description,
    openGraph: { title, description, images: [OG_IMAGE] },
    // Item pages are offered to search engines in English and Korean only: crawling ~50,000 pages in four languages
    // used up the free hosting quota (robots.txt keeps crawlers off the Japanese and Chinese copies).
    alternates: { canonical: localePath(path, hasLocale(lang) ? lang : DEFAULT_LOCALE), languages: { en: path, ko: localePath(path, "ko"), "x-default": path } },
  };
}

// An item's address with each name segment URL-encoded.
export const itemPath = (name: string, type: string) => itemHref(name, type).split("/").map(encodeURIComponent).join("/");

// Every item page a search engine should know: listed, active, not hidden. Under the 50,000-URL sitemap limit the least popular
// servers fall out; skills, rules and stacks never do (DuoM's own rules and stacks have no popularity).
const sitemapQuery = (db: Db) =>
  db
    .select({ name: items.name, type: items.type, updated: items.registryUpdatedAt, known: sql<boolean>`${items.popularity} >= 30` })
    .from(items)
    // shortcut: Googlebot reads up to 5,000 of these pages a day, fine on Cloud Run; back to popularity 20 (~5,000 servers) on a
    // host with little free CPU (Vercel ran out of it on 2026-12-12).
    .where(and(eq(items.status, "active"), isNull(items.hiddenAt), eq(items.listed, true), or(ne(items.type, "mcp"), inSearch)))
    .orderBy(sql`${items.type} = 'mcp'`, desc(items.popularity), asc(items.name))
    .limit(49_000);

// Saved as a file by the nightly `lists` job: these 4 MB were read from the database again at every start of a server.
const SITEMAP_FILE = "sitemap-rows.json";
const SITEMAP = z.array(z.object({ name: z.string(), type: z.enum(ITEM_TYPES), updated: z.coerce.date(), known: z.boolean() }));
export async function sitemapRows() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days"); // the sitemap is fetched often; read the ~49k rows once, not on every fetch
  try {
    const file = await getFile(SITEMAP_FILE);
    if (file) return SITEMAP.parse(JSON.parse(new TextDecoder().decode(file)));
  } catch (e) {
    console.error("sitemap file not read", String(e));
  }
  return sitemapQuery(await getDb());
}

// An MCP server, with its registry JSON known to be there.
export async function getServer(name: string) {
  const row = await getItem(name);
  return row?.type === "mcp" && row.serverJson ? { ...row, serverJson: row.serverJson } : undefined;
}

// Registry data is third-party input: only plain https links reach an href.
export const httpsOnly = (u?: string | null) => {
  try {
    return u && new URL(u).protocol === "https:" ? u : undefined;
  } catch {
    return undefined;
  }
};

type Row = NonNullable<Awaited<ReturnType<typeof getItem>>>;

// Public JSON shape of an item, shared by the REST API and the MCP servers.
export function publicItem(s: Row) {
  return {
    name: s.name,
    type: s.type,
    title: s.title,
    description: s.description,
    version: s.version,
    owner: s.ownerName,
    repository: s.repoUrl,
    website: s.websiteUrl,
    runs: s.kinds,
    category: s.category,
    auth: s.auth,
    signals: s.signals,
    signalSummary: { count: s.signalCount, highest: s.signalLevel },
    popularity: s.popularity, // 0-100, formula at /docs#popularity
    githubStars: s.stars,
    weeklyDownloads: s.weeklyDownloads, // npm + PyPI
    license: s.license,
    // Skill: pinned commit and files; stack: member item names.
    ...(s.content?.kind === "skill" && { commit: s.content.commit, files: s.content.files.map((f) => f.path) }),
    ...(s.content?.kind === "stack" && { members: s.content.members }),
    updatedAt: s.registryUpdatedAt,
    url: itemHref(s.name, s.type),
    install: `npx @duom/cli add ${s.name}`,
  };
}

export async function getItems(names: string[]) {
  if (!names.length) return new Map<string, Row>();
  const db = await getDb();
  const rows = await db.select(ITEM).from(items).where(and(inArray(items.name, names), isNull(items.hiddenAt)));
  return new Map(rows.map((r) => [r.name, r]));
}

// What the home page draws besides the list: the servers in its example, one real stack, one real rule, and how many
// listed servers carry each risk level.
const HOME_TOOLS = ["io.github.getsentry/sentry-mcp", "io.github.github/github-mcp-server", "app.linear/linear", "com.slack/mcp"];
export async function homePicks() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const db = await getDb();
  const [picked, lists] = await Promise.all([getItems([...HOME_TOOLS, "stack/nextjs-vercel", "rule/react"]), savedLists()]);
  const risk = (lists?.counts ?? (await countsOf(db))).filter((c) => c.type === "mcp");
  const sum = (rows: typeof risk) => rows.reduce((a, r) => a + r.n, 0);
  const stack = picked.get("stack/nextjs-vercel");
  const rule = picked.get("rule/react")?.content;
  const names = stack?.content?.kind === "stack" ? stack.content.members : [];
  const found = await getItems(names);
  const small = (from: typeof picked, list: string[]) => list.flatMap((n) => from.get(n) ?? []).map((r) => ({ name: r.name, type: r.type, title: r.title, icon: r.icon }));
  const level = (l: string) => sum(risk.filter((r) => r.level === l));
  return {
    tools: small(picked, HOME_TOOLS),
    stack: { title: stack?.title ?? "", members: small(found, names) },
    rule: rule?.kind === "rule" ? rule.body : "",
    risk: { total: sum(risk), high: level("high"), medium: level("medium"), low: level("low") },
  };
}

// The skills this one does nothing without (lib/skill-needs.ts), and what those need in turn: same repo, in the catalog.
export async function skillNeeds(s: Pick<Row, "name" | "readmeMd">) {
  const repo = s.name.slice(0, s.name.lastIndexOf("/") + 1);
  const needs = new Map<string, { name: string; title: string }>();
  for (let from: Pick<Row, "name" | "readmeMd">[] = [s]; from.length; ) {
    const names = from.flatMap((r) => requiredSkills(r.readmeMd ?? "", r.name.slice(repo.length)).map((slug) => repo + slug));
    const found = [...(await getItems([...new Set(names)].filter((n) => n !== s.name && !needs.has(n)))).values()].filter((r) => r.type === "skill" && r.status === "active");
    for (const r of found) needs.set(r.name, { name: r.name, title: r.title });
    from = found;
  }
  return [...needs.values()];
}

// Everything needed to install one item for one client: the REST install endpoint, the MCP tool and the CLI all use this.
export async function installPlan(s: Row, client: string) {
  const base = { name: s.name, type: s.type, title: s.title, version: s.version, signals: s.signals, signalSummary: { count: s.signalCount, highest: s.signalLevel } };
  const c = s.content;
  if (s.type === "mcp" && s.serverJson)
    return { ...base, options: installOptions(s.serverJson).filter((o) => runsIn(client, o.launch)).map((o) => ({ option: o.label, runs: o.runs, launch: o.launch, ...o.clients.find((x) => x.id === client)! })) };
  // needs: installed with it by the CLI (1.4.9 and later).
  if (c?.kind === "skill") return { ...base, skill: skillInstall(c, s.name.split("/").pop()!, client, s.license), needs: (await skillNeeds(s)).map((n) => n.name) };
  if (c?.kind === "rule") return { ...base, rule: ruleInstall(s.name, c.body, client) };
  if (c?.kind === "stack") {
    const found = await getItems(c.members);
    const members = c.members.map((n) => ({ name: n, type: found.get(n)?.type ?? null, title: found.get(n)?.title ?? n, available: found.get(n)?.status === "active" }));
    return { ...base, members };
  }
  return base;
}

// After a job or an admin changes the catalog: the next visit renders with fresh data. Not "max": with it the list
// baked into the page's prerendered RSC (kept on disk by next start) kept showing old scores after a rescore.
export const revalidateCatalog = () => revalidateTag(CATALOG_TAG, { expire: 0 });
