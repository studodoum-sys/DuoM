import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

// shortcut: embedded PGlite in .data/ works for one process only; switch to Neon (drizzle-orm/neon-http) before deploying
function open() {
  mkdirSync(".data", { recursive: true });
  const db = drizzle({ client: new PGlite(".data/pglite", { extensions: { pg_trgm } }), schema, casing: "snake_case" });
  return { db, ready: migrate(db, { migrationsFolder: "drizzle" }) };
}

export type Db = ReturnType<typeof open>["db"];

// Opened on first use, not at import (builds import this file). One instance across dev hot reloads:
// two PGlite instances on one folder corrupt it.
const g = globalThis as unknown as { duomDb?: ReturnType<typeof open> };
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

// Writes everything to disk now. Called at the end of the bulk jobs: a server stopped hard (Windows Stop-Process)
// after a large job without it left duplicate rows and broken indexes on 2026-12-05.
// It also refreshes the planner's statistics: PGlite has no autovacuum, and with none the translation job's query took
// 80 s instead of 0.14 s (2026-12-05), stalling every page. The whole database takes ~1.5 s, so the frequent translate
// job does only its own table.
export async function flush(analyze: "all" | "translations" = "all") {
  const db = await getDb();
  await db.execute(analyze === "all" ? sql`analyze` : sql`analyze translations`);
  await db.execute(sql`checkpoint`);
}
