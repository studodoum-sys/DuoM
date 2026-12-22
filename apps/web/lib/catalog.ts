import { and, arrayContains, asc, count, desc, eq, gte, inArray, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { z } from "zod";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { notFound } from "next/navigation";
import { getDb, type Db } from "@/db/client";
import { OG_IMAGE } from "./site";
import { DEFAULT_LOCALE, fmt, hasLocale, localePath } from "./i18n/config";
import { getDict } from "./i18n";
import { inLang } from "./translate-page";
import { items, translations, type ItemType } from "@/db/schema";
import { itemHref, RUNS, type ListParams } from "./catalog-params";
import { installOptions } from "./install-config";
import { TESTY_SQL } from "./derive";
import { searchPhrase, searchWords } from "./search-words";
import { pickTopic, TOPICS, wordPattern } from "./topics";
import { ruleInstall, skillInstall } from "./item-install";
import { CATEGORIES } from "./categories";
import { isCurrent } from "./code-scan";
import { releaseVersion } from "./latest";
import { peek } from "./skill-peek";

export const PAGE_SIZE = 30;

// Most registry names start with io.github., so "github" would match nearly everything: the prefix is left out.
const searchName = sql`regexp_replace(${items.name}, '^io[.]github[.]', '')`;
// Same expression as the items_search_trgm index, so substring search uses it.
const searchText = sql`(${items.title} || ' ' || ${searchName} || ' ' || ${items.description})`;
const likeOf = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

// Every word must be there, in any order. A word not in Latin letters is also looked for in the translated descriptions
// (documents, stored as "doc:...", are left out).
const matches = (q: string) =>
  and(
    ...searchWords(q).map(({ text, english }) =>
      or(
        sql`${searchText} ILIKE ${likeOf(english ?? text)}`,
        /[^\x00-\x7f]/.test(text)
          ? sql`${items.name} in (select ${translations.name} from ${translations} where ${translations.name} not like 'doc:%' and ${translations.text} ILIKE ${likeOf(text)})`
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
    p.q ? matches(p.q) : undefined,
    run ? arrayContains(items.kinds, [run.raw]) : undefined,
    p.cat ? eq(items.category, p.cat) : undefined,
    p.by ? eq(items.ownerName, p.by) : undefined,
  );
}

// One repo, many servers (Babylon.js publishes 7 from one repo): they share its stars, tie on popularity and used to fill
// the top of the list side by side. A repo's third MCP server onward drops 20 points in the popular order only; nothing is hidden.
const REPO = sql`case when ${items.type} = 'mcp' and ${items.repoUrl} is not null then lower(regexp_replace(${items.repoUrl}, '(\\.git)?/*$', '')) else ${items.name} end`;
// Stored by rankRepos() (the daily job, before the lists are refreshed), so a list reads it in index order instead of ranking every row.
// shortcut: ranked across the whole catalog, not within a filtered list, and a server hidden mid-day keeps its siblings' scores until the next run.
export async function rankRepos(db: Db) {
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

// With a query: the company's own MCP server ("notion" listed a stranger's server with 6 stars first), the exact title, then titles that start with it, then it anywhere in the title or name, then description-only
// matches. Without the "starts with" step, "postgres" listed a dozen "Oracle To Postgres ..." skills before any Postgres server.
const order = (p: ListParams) => {
  if (!p.q) return ORDER[p.sort];
  const q = searchPhrase(p.q);
  return [
    sql`case when ${items.featured} and ${items.type} = 'mcp' and ${items.title} ILIKE ${likeOf(q).slice(1)} then 0
      when lower(${items.title}) = lower(${q}) then 1
      when ${items.title} ILIKE ${likeOf(q).slice(1)} then 2
      when ${items.title} ILIKE ${likeOf(q)} or ${searchName} ILIKE ${likeOf(q)} then 3 else 4 end`,
    ...ORDER[p.sort],
  ];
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
    auth: items.auth,
    signalCount: items.signalCount,
    signalLevel: items.signalLevel,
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
  const found = new Map((await db.select(CARD).from(items).where(inArray(items.name, names))).map((r) => [r.name, r]));
  return names.flatMap((n) => found.get(n) ?? []);
}

// spread: the skills tab shows every maker's most popular skill, then every maker's second, and so on. One repo holds the
// top 15 places by popularity, so the plain order was one face repeated. The API keeps the plain order.
export async function listServers(p: ListParams, page: number, spread = false) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days"); // jobs call revalidateCatalog() when the data changes, so a long life only saves database wake-ups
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

// Every listed skill, most popular first, for the shelves on the skills tab (about 1,200 small rows).
export async function skillRows() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const db = await getDb();
  return db
    .select(CARD)
    .from(items)
    .where(where({ q: "", type: "skill", run: "", cat: "", sort: "popular", all: false }))
    .orderBy(...ORDER.popular);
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
export async function checkPicks() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  return (await cardsOf(await getDb(), CHECK_PICKS)).map((r) => ({ name: r.name, title: r.title, icon: r.icon }));
}

// A topic page (/topics/<slug>): the listed MCP servers whose title or short name has the topic's words, official ones
// first, then by popularity. Counts are of every match; the rows are the first few, one per maker.
export async function topicServers(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const topic = TOPICS.find((t) => t.slug === slug);
  if (!topic) return { rows: [], total: 0, official: 0, high: 0 };
  const text = sql`lower(${items.title} || ' / ' || translate(regexp_replace(${items.name}, '^.*/', ''), '._-', '   '))`;
  const db = await getDb();
  const names = await db
    .select({ name: items.name })
    .from(items)
    .where(and(where({ q: "", type: "mcp", run: "", cat: "", sort: "popular", all: false }), sql`${text} ~ ${wordPattern(topic.words)}`, topic.not ? sql`not ${text} ~ ${topic.not}` : undefined))
    .orderBy(desc(items.featured), ...ORDER.popular);
  const rows = await cardsOf(db, names.map((r) => r.name));
  return { rows: pickTopic(rows), total: rows.length, official: rows.filter((r) => r.featured).length, high: rows.filter((r) => r.signalLevel === "high").length };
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
  const cards = new Map((await cardsOf(db, picked.flatMap((c) => c.servers.map((s) => s.name)))).map((r) => [r.name, r]));
  return picked
    .map((c) => ({ category: c.category, servers: c.servers.flatMap((s) => { const card = cards.get(s.name); return card ? [{ ...card, version: s.version }] : []; }) }))
    .filter((c) => c.servers.length);
}

// Other skills by the same maker, most popular first, for the skill page.
export async function makerSkills(owner: string, exclude: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const db = await getDb();
  return db
    .select(CARD)
    .from(items)
    .where(and(where({ q: "", type: "skill", run: "", cat: "", sort: "popular", all: false, by: owner }), ne(items.name, exclude)))
    .orderBy(...ORDER.popular)
    .limit(5);
}

export async function countServers(p: ListParams) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days"); // jobs call revalidateCatalog() when the data changes, so a long life only saves database wake-ups
  const db = await getDb();
  const [{ n }] = await db.select({ n: count() }).from(items).where(where(p));
  return n;
}

// React cache: generateMetadata and the page ask for the same item in one request; the database is read once.
// Not "use cache": the README refresh writes readmeFetchedAt to the row, and a stale cached row would refetch on every view.
export const getItem = cache(async (name: string) => {
  const db = await getDb();
  const [row] = await db.select().from(items).where(and(eq(items.name, name), isNull(items.hiddenAt)));
  return row;
});

// Title and description of an item page, for search engines and link previews.
export async function itemMeta(name: string, lang: string) {
  const s = await getItem(name);
  // Here and not only in the page: crawlers get the metadata before the first byte, so this answers them with a real 404.
  // The page's own notFound() comes after streaming started, when the status is already 200.
  if (!s || (s.type !== "mcp" && s.status !== "active")) notFound();
  const path = itemPath(s.name, s.type);
  const l = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const m = getDict(l).meta;
  // Worded for what people search ("playwright mcp 설치", "… cursor"): what it is, where it installs, what DuoM checks.
  const [{ description: about }] = await inLang([s], l, false); // stored translation only, no new work for a crawler
  const cut = about.length > 110 ? `${about.slice(0, 109).trimEnd()}…` : about.trim();
  const clip = /[.!?。！？…]$/.test(cut) ? cut : `${cut}${l === "ja" || l === "zh" ? "。" : "."}`; // registry text often has no full stop
  const kind = s.type === "mcp" ? { title: m.mcpTitle, desc: m.mcpDesc } : s.type === "skill" ? { title: m.skillTitle, desc: m.skillDesc } : null;
  // People search "<name> mcp"; about half of the servers leave the word out of their own name.
  const title = kind ? fmt(kind.title, { title: s.type === "mcp" && !/mcp/i.test(s.title) ? `${s.title} MCP` : s.title }) : s.title;
  const description = kind
    ? `${clip} ${fmt(kind.desc, { official: s.featured ? m.officialServer : "", signals: s.signalCount ? fmt(m.itemSignals, { n: s.signalCount }) : m.itemNoSignals })}`
    : about;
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

// Every item page a search engine should know: listed, active, not hidden. Most popular first, under the 50,000-URL sitemap limit.
export async function sitemapRows() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days"); // the sitemap is fetched often; read the ~49k rows once, not on every fetch
  const db = await getDb();
  return db
    .select({ name: items.name, type: items.type, updated: items.registryUpdatedAt })
    .from(items)
    // MCP servers below popularity 20 (~43k, many mass-published by a few accounts) stay out: crawlers rendered them all
    // on every visit and used up the free Vercel CPU. Their pages still work and are reachable from the list.
    .where(and(eq(items.status, "active"), isNull(items.hiddenAt), eq(items.listed, true), or(ne(items.type, "mcp"), gte(items.popularity, 20))))
    .orderBy(desc(items.popularity), asc(items.name))
    .limit(49_000);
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
  const rows = await db.select().from(items).where(and(inArray(items.name, names), isNull(items.hiddenAt)));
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
  const [picked, risk] = await Promise.all([
    getItems([...HOME_TOOLS, "stack/nextjs-vercel", "rule/react"]),
    db.select({ level: items.signalLevel, n: count() }).from(items).where(where({ q: "", type: "mcp", run: "", cat: "", sort: "popular", all: false })).groupBy(items.signalLevel),
  ]);
  const stack = picked.get("stack/nextjs-vercel");
  const rule = picked.get("rule/react")?.content;
  const names = stack?.content?.kind === "stack" ? stack.content.members : [];
  const found = await getItems(names);
  const small = (from: typeof picked, list: string[]) => list.flatMap((n) => from.get(n) ?? []).map((r) => ({ name: r.name, type: r.type, title: r.title, icon: r.icon }));
  const level = (l: string) => risk.find((r) => r.level === l)?.n ?? 0;
  return {
    tools: small(picked, HOME_TOOLS),
    stack: { title: stack?.title ?? "", members: small(found, names) },
    rule: rule?.kind === "rule" ? rule.body : "",
    risk: { total: risk.reduce((a, r) => a + r.n, 0), high: level("high"), medium: level("medium"), low: level("low") },
  };
}

// Everything needed to install one item for one client: the REST install endpoint, the MCP tool and the CLI all use this.
export async function installPlan(s: Row, client: string) {
  const base = { name: s.name, type: s.type, title: s.title, version: s.version, signals: s.signals, signalSummary: { count: s.signalCount, highest: s.signalLevel } };
  const c = s.content;
  if (s.type === "mcp" && s.serverJson)
    return { ...base, options: installOptions(s.serverJson).map((o) => ({ option: o.label, runs: o.runs, launch: o.launch, ...o.clients.find((x) => x.id === client)! })) };
  if (c?.kind === "skill") return { ...base, skill: skillInstall(c, s.name.split("/").pop()!, client, s.license) };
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
