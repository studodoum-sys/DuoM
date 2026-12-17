import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { sql } from "drizzle-orm";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { Pool } from "pg";
import * as schema from "./schema";

// DATABASE_URL set (production, e.g. Supabase's transaction pooler URL): Postgres, migrated at deploy time (`pnpm db:migrate`), never
// at request time, since serverless instances start in parallel. Unset (local development): embedded PGlite in .data/,
// migrated on first use; one process only.
const pg = () => process.env.DATABASE_URL;

function open(url = pg()) {
  if (url) {
    const pool = new Pool({ connectionString: url, max: 5 });
    // Same query builder as PGlite; only the driver differs, so one type serves both.
    const db = drizzlePg({ client: pool, schema, casing: "snake_case" }) as unknown as ReturnType<typeof openLite>;
    return { db, ready: Promise.resolve() };
  }
  const db = openLite();
  return { db, ready: migrate(db, { migrationsFolder: "drizzle" }) };
}

function openLite() {
  mkdirSync(".data", { recursive: true });
  return drizzle({ client: new PGlite(".data/pglite", { extensions: { pg_trgm } }), schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof openLite>;

// Opened on first use, not at import (builds import this file). One instance across dev hot reloads:
// two PGlite instances on one folder corrupt it.
const g = globalThis as unknown as { duomDb?: ReturnType<typeof open>; duomAccounts?: ReturnType<typeof open> };
const instance = () => (g.duomDb ??= open());

export async function getDb() {
  const i = instance();
  try {
    await i.ready;
  } catch (e) {
    g.duomDb = undefined; // let the next request retry instead of caching the failure
    throw e;
  }
  return i.db;
}

// For libraries that need the instance synchronously (Better Auth); callers await getDb() first.
export const dbNow = () => instance().db;

// Accounts, sessions, API keys and reports live in their own Postgres (Supabase) when ACCOUNTS_DATABASE_URL is set, so
// the catalog database (its own Supabase project) running out of its free quota doesn't stop sign-in and keys, and the other way round.
// Unset: the same database as the catalog.
const accounts = () => (process.env.ACCOUNTS_DATABASE_URL ? (g.duomAccounts ??= open(process.env.ACCOUNTS_DATABASE_URL)) : instance());

export async function getAccountsDb() {
  if (!process.env.ACCOUNTS_DATABASE_URL) return getDb();
  return accounts().db;
}

export const accountsDbNow = () => accounts().db;

// PGlite only (Postgres has autovacuum and its own durability). Writes everything to disk now; called at the end of the
// bulk jobs: a server stopped hard (Windows Stop-Process) after a large job without it left duplicate rows and broken
// indexes on 2026-12-05. It also refreshes the planner's statistics: PGlite has no autovacuum, and with none the
// translation job's query took 80 s instead of 0.14 s (2026-12-05), stalling every page. The whole database takes
// ~1.5 s, so the frequent translate job does only its own table.
export async function flush(analyze: "all" | "translations" = "all") {
  if (pg()) return;
  const db = await getDb();
  await db.execute(analyze === "all" ? sql`analyze` : sql`analyze translations`);
  await db.execute(sql`checkpoint`);
}
