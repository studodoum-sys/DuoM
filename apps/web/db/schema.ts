import { sql } from "drizzle-orm";
import { boolean, customType, index, integer, jsonb, pgTable, primaryKey, real, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { ServerJson } from "../lib/install-config";
import type { Signal } from "../lib/signals";
import type { ToolList } from "../lib/tools";

// Everything in the catalog, one row per item, split by type. Registration, owner check, reviews and risk checks
// work the same for every type; a new type only adds how it is filled in (lib/content/*) and how it installs.
export const ITEM_TYPES = ["mcp", "skill", "stack", "rule", "agent", "command", "hook"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

// Type-specific data. MCP servers keep theirs in serverJson.
export type ItemContent =
  | { kind: "skill"; repo: string; commit: string; dir: string; files: { path: string; size: number }[]; licenseFile?: string } // licenseFile: repo-root LICENSE, installed too when the folder has none
  | { kind: "rule"; body: string }
  | { kind: "stack"; members: string[]; notes?: Record<string, { en: string; ko: string }> }; // notes: why each member is in

// Latest version of each item. Version history (item_versions) comes with GitHub registration in v0.3.
export const items = pgTable(
  "items",
  {
    // MCP: the registry name (io.github.owner/repo). Other types carry their type as the first segment
    // (skill/owner/repo/name, stack/slug, rule/slug), which is also what `npx @duom/cli add` takes.
    name: text().primaryKey(),
    type: text().$type<ItemType>().notNull().default("mcp"),
    title: text().notNull(), // display title (lib/derive.ts), not the raw registry title
    description: text().notNull(),
    version: text().notNull(),
    repoUrl: text(),
    websiteUrl: text(),
    kinds: text().array().notNull(), // raw registry types: npm, pypi, oci, mcpb, remote ...
    status: text().notNull(), // registry status: active, deprecated, deleted; pending = added by a maker, hidden until an admin approves its name
    source: text().notNull().default("official"), // official (MCP Registry) | vendor (lib/vendors.ts) | known (lib/known-servers.ts) | user (added by its maker, lib/submit.ts) | duom content
    featured: boolean().notNull().default(false),
    serverJson: jsonb().$type<ServerJson>(), // MCP only
    content: jsonb().$type<ItemContent>(), // other types
    license: text(), // SPDX id; skills are only imported under a license that allows it
    registryUpdatedAt: timestamp({ withTimezone: true }).notNull(),
    firstSeenAt: timestamp({ withTimezone: true }).notNull(),
    // Derived at sync time (lib/derive.ts)
    ownerName: text().notNull(),
    ownerAvatar: text(),
    icon: text(), // our own copy: /icons/<sha256>.<ext> (lib/icons.ts), never a third-party URL
    iconSource: text(), // upload | registry | account (verified GitHub owner) | favicon | github (repo owner) | null = none found (letter tile)
    iconHash: text(),
    iconCheckedAt: timestamp({ withTimezone: true }),
    readmeMd: text(),
    readmeFetchedAt: timestamp({ withTimezone: true }),
    auth: text(), // key | none | null = unknown
    category: text().notNull(),
    categorySource: text().notNull().default("auto"), // manual = set by an admin, sync keeps it
    listed: boolean().notNull(), // passes the quality bar for the default list
    hiddenAt: timestamp({ withTimezone: true }), // set by an admin from a report: gone from lists, pages and the API; sync keeps it
    signals: jsonb().$type<Signal[]>().notNull(),
    signalCount: integer().notNull(),
    signalLevel: text(),
    // Code checks (lib/code-scan.ts): the package's own code and known vulnerabilities, for the version below.
    codeSignals: jsonb().$type<Signal[]>(),
    codeCheckedVersion: text(),
    codeCheckedAt: timestamp({ withTimezone: true }),
    // Direct dependencies as installed today (lib/deps.ts), resolved for depsVersion; null: deps.dev did not know them.
    deps: jsonb().$type<{ system: "npm" | "pypi"; name: string; version: string }[]>(),
    depsVersion: text(),
    depsCheckedAt: timestamp({ withTimezone: true }),
    // Remote servers: the tools it offers without a login (lib/tools.ts), or why they could not be read.
    tools: jsonb().$type<ToolList | { why: "login" | "failed" }>(),
    toolsCheckedAt: timestamp({ withTimezone: true }),
    codeRead: boolean(), // the last code check could read the package code; false: remote-only excluded, Docker, a binary or a failed download
    // Popularity (lib/popularity.ts)
    stars: integer(),
    weeklyDownloads: integer(),
    scoredDownloads: integer(), // what the score counts: general libraries (no "mcp" in name/keywords) at 10%
    installs: integer(), // skills: all-time installs counted by skills.sh, per skill (repo stars are shared by every skill of a repo)
    popularity: real().notNull().default(0),
    listScore: real(), // the "Popular" order: popularity, minus 20 from a repo's third server on (rankRepos); null until the next daily job
    popularityCheckedAt: timestamp({ withTimezone: true }),
    duomInstalls: integer().notNull().default(0), // installs and starts through the DuoM CLI, counted without who (app/api/v1/install)
    // Maker (lib/maker.ts): set when the GitHub account in an io.github.<login>/ name signs in to DuoM; sync keeps both.
    makerVerifiedAt: timestamp({ withTimezone: true }),
    makerNote: text(), // the maker's answer to the risk signals, plain text, 500 characters at most
  },
  (t) => [
    index("servers_popularity_index").on(t.popularity),
    index("servers_registry_updated_at_index").on(t.registryUpdatedAt),
    index("servers_first_seen_at_index").on(t.firstSeenAt),
    index().on(t.type),
    // items_featured_popularity_registry_updated_at_index (migration 0003) was dropped by hand on 2026-12-27: 16 MB, nothing read it any
    // more. The next generated migration will hold its DROP INDEX: write it as DROP INDEX IF EXISTS.
    // Lists and counts read this small copy (about 13 MB) instead of the whole table (about 150 MB): the free database server
    // has 0.5 GB of memory, and a full read took over 10 seconds under load. Keep every column the list filters or sorts by here.
    index("items_list_index")
      .on(t.type, t.popularity.desc().nullsFirst(), t.name, t.repoUrl, t.featured, t.registryUpdatedAt, t.category, t.signalLevel, t.kinds, t.title, t.listScore)
      .where(sql`${t.status} = 'active' and ${t.hiddenAt} is null and ${t.listed}`),
    // The "Popular" order straight from an index: ranking every row by repo at request time took 0.4 to 1 s per list.
    index("items_list_order")
      .on(t.type, sql`coalesce(${t.listScore}, ${t.popularity}) desc`, sql`${t.popularity} desc`, sql`${t.featured} desc`, sql`${t.registryUpdatedAt} desc`, t.name) // plain desc (nulls first), as the ORDER BY says
      .where(sql`${t.status} = 'active' and ${t.hiddenAt} is null and ${t.listed}`),
    // A maker's servers by name prefix (lower(name) like 'io.github.<login>/%'): sign-in, Settings and Add MCP read it; without it each read scanned every row (about 3 s).
    index("items_name_lower_prefix").on(sql`lower(${t.name}) text_pattern_ops`),
    // A maker's skills (every skill page and maker page asks): without it each read went through every skill.
    index("items_skill_owner").on(t.ownerName).where(sql`${t.type} = 'skill'`),
    // The admin list of servers added by their makers: without it each page load read the whole table (about 15 s).
    index("items_user_added").on(t.firstSeenAt.desc()).where(sql`${t.source} = 'user'`),
    // The servers whose code check is due (lib/code-scan.ts refreshCodeSignals and refreshVulns): each batch of 300 and each count of what is left read the whole table (about 15 s each).
    index("items_code_due").on(t.popularity.desc().nullsFirst()).where(sql`${t.type} = 'mcp' and ${t.hiddenAt} is null and not ${t.kinds} <@ array['remote']::text[] and (${t.codeCheckedVersion} is null or ${t.codeCheckedVersion} <> ${t.version})`),
    // Substring search (ILIKE %q%) over title, name and description.
    index("items_search_trgm").using("gin", sql`(${t.title} || ' ' || regexp_replace(${t.name}, '^io[.]github[.]', '') || ' ' || ${t.description}) gin_trgm_ops`),
  ],
);

// Only finished runs count as the next incremental starting point.
export const syncRuns = pgTable("sync_runs", {
  id: serial().primaryKey(),
  startedAt: timestamp({ withTimezone: true }).notNull(),
  finishedAt: timestamp({ withTimezone: true }),
  count: integer().notNull().default(0),
  error: text(),
});

// ---- Accounts (Better Auth core tables; field names must match Better Auth's) ----
export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  githubLogin: text(), // from the GitHub profile; used to match io.github.<login>/ server namespaces
  marketingOptIn: boolean().notNull().default(false), // optional box at sign-up: product news by email
  fixMailed: text().array().notNull().default([]), // what the maker was told about (toldEntry in lib/maker.ts)
  fixMailOff: boolean().notNull().default(false), // pressed "Stop these emails" in one
  quietMailedAt: timestamp({ withTimezone: true }), // last "nothing new" email about watched servers (lib/watch.ts quietDue)
  quietMailOff: boolean().notNull().default(false), // turned only that email off
  onboardedAt: timestamp({ withTimezone: true }), // finished or closed the first-visit tour (app/tour.tsx)
  role: text().notNull().default("user"), // user | maker | moderator | admin | super_admin (plan §6); maker is set by an admin
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text().primaryKey(),
  token: text().notNull().unique(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  ipAddress: text(),
  userAgent: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const account = pgTable("account", {
  id: text().primaryKey(),
  accountId: text().notNull(), // GitHub numeric user id for providerId = github
  providerId: text().notNull(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text(),
  refreshToken: text(),
  idToken: text(),
  accessTokenExpiresAt: timestamp({ withTimezone: true }),
  refreshTokenExpiresAt: timestamp({ withTimezone: true }),
  scope: text(),
  password: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// Plan §5: only the SHA-256 hash and a display prefix are stored; the key itself is shown once.
export const apiKeys = pgTable("api_keys", {
  id: serial().primaryKey(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text().notNull(),
  prefix: text().notNull(),
  keyHash: text().notNull().unique(),
  scopes: text().array().notNull(),
  lastUsedAt: timestamp({ withTimezone: true }),
  expiresAt: timestamp({ withTimezone: true }),
  revokedAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// Messages people send from the site: maker waitlist sign-ups and reports / takedown requests. Read by admins.
export const requests = pgTable("requests", {
  id: serial().primaryKey(),
  kind: text().notNull(), // "waitlist" | "report"
  reason: text(), // reports: one of REPORT_REASONS (lib/requests.ts)
  email: text().notNull(),
  item: text(), // the item a report is about
  message: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// Machine translations of item descriptions (lib/translate.ts). `source` is the text it was made from, so a changed
// description is shown in its original language until it is translated again.
export const translations = pgTable(
  "translations",
  {
    name: text().notNull(),
    lang: text().notNull(),
    source: text().notNull(),
    text: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.name, t.lang] })],
);

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({ dataType: () => "bytea" });

// Stored files in production (lib/file-store.ts): icons, shrunk to 128px, and the generic-icon list. Serverless has
// no lasting disk, and at ~90 MB they fit in the database, so no separate storage service is needed.
export const files = pgTable("files", {
  name: text().primaryKey(),
  type: text().notNull(),
  body: bytea().notNull(),
});

// Star ratings and short reviews, one per account and item. Checked before saving (lib/moderation.ts); an admin can hide one.
export const reviews = pgTable(
  "reviews",
  {
    id: serial().primaryKey(),
    item: text().notNull(),
    userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
    rating: integer().notNull(), // 1..5
    body: text().notNull().default(""),
    hiddenAt: timestamp({ withTimezone: true }),
    hiddenReason: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex().on(t.item, t.userId), index().on(t.userId)],
);

// Every suspension stays on record (who, why, until when, lifted or not): the user sees theirs, admins see all.
export const suspensions = pgTable(
  "suspensions",
  {
    id: serial().primaryKey(),
    userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
    reason: text().notNull(),
    until: timestamp({ withTimezone: true }), // null = permanent
    byUserId: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    liftedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index().on(t.userId)],
);

// Replies under a review, from any member. Same checks as reviews; an admin can hide one.
export const reviewReplies = pgTable(
  "review_replies",
  {
    id: serial().primaryKey(),
    reviewId: integer().notNull().references(() => reviews.id, { onDelete: "cascade" }),
    userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
    body: text().notNull(),
    hiddenAt: timestamp({ withTimezone: true }),
    hiddenReason: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.reviewId), index().on(t.userId)],
);

// Remote MCP tool calls and config checks ("check:web" ...) per UTC day (lib/count.ts). Counts only: no query, IP, key or user is stored.
export const mcpCalls = pgTable("mcp_calls", { day: text().notNull(), tool: text().notNull(), calls: integer().notNull().default(0) }, (t) => [
  primaryKey({ columns: [t.day, t.tool] }),
]);

// Servers a user watches (lib/watch.ts, app/watch-actions.ts): an email when one gets a new advisory or falls a major version
// behind, or does something new. Only the names the user picked, the version their config pins (null: none, so the
// registry's is watched) and the language of the page they picked them on; sentKey is the state last emailed (or the
// state at watch time, so nothing already seen is sent).
export const watches = pgTable(
  "watches",
  {
    userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
    itemName: text().notNull(),
    version: text(),
    lang: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    sentKey: text().notNull(),
    sentAt: timestamp({ withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemName] })],
);
