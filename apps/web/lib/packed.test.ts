import assert from "node:assert/strict";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { eq, getTableColumns } from "drizzle-orm";
import { pgTable, text, timestamp, integer, real, boolean, jsonb } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/pglite";
import { packed } from "./packed.ts";

// The kinds of columns the items table has.
const things = pgTable("things", {
  name: text().primaryKey(),
  kinds: text().array().notNull(),
  at: timestamp({ withTimezone: true }).notNull(),
  seenAt: timestamp({ withTimezone: true }),
  n: integer(),
  score: real().notNull(),
  yes: boolean(),
  list: jsonb().$type<{ id: string; n?: number }[]>(),
  why: jsonb().$type<{ why: string }>(),
});

test("a row read as one column is the row read column by column", async () => {
  const lite = new PGlite();
  const db = drizzle({ client: lite, casing: "snake_case" });
  await lite.exec("create table things (name text primary key, kinds text[] not null, at timestamptz not null, seen_at timestamptz, n int, score real not null, yes boolean, list jsonb, why jsonb)");
  await db.insert(things).values([
    { name: 'a "quoted", 한글 \\ name', kinds: ["npm", 'od"d,{}'], at: new Date("2026-12-29T07:41:03.123Z"), n: 7, score: 12.34, yes: false, list: [{ id: "x", n: 1 }, { id: "null" }], why: { why: "login" } },
    { name: "b", kinds: [], at: new Date(0), seenAt: new Date("2027-01-05T00:00:00+09:00"), score: 0, list: [] },
  ]);
  for (const name of ['a "quoted", 한글 \\ name', "b"]) {
    const [plain] = await db.select().from(things).where(eq(things.name, name));
    const [{ row }] = await db.select({ row: packed(getTableColumns(things)) }).from(things).where(eq(things.name, name));
    assert.deepEqual(row, plain);
    assert.ok(row.at instanceof Date);
  }
  assert.deepEqual(await db.select({ row: packed(getTableColumns(things)) }).from(things).where(eq(things.name, "none")), []);
  await lite.close();
});
