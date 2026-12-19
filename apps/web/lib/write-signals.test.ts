import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { sql } from "drizzle-orm";
import { writeSignals } from "./code-scan.ts";

test("writeSignals writes many rows at once, with the count and level", async () => {
  const db = drizzle({ client: new PGlite(), casing: "snake_case" });
  await db.execute(sql`create table items (name text primary key, signals jsonb, signal_count int, signal_level text, code_signals jsonb)`);
  await db.execute(sql`insert into items(name) values ('a'),('b'),('c')`);
  const s = (severity: "info" | "low" | "high") => ({ ruleId: "x", severity, message: "m", evidence: "e" });
  await writeSignals(db as never, "signals", [{ name: "a", signals: [s("info")] }, { name: "b", signals: [s("low"), s("high")] }]);
  await writeSignals(db as never, "code_signals", [{ name: "c", signals: [s("low")] }]);
  const { rows } = await db.execute(sql`select name, signal_count, signal_level, jsonb_array_length(code_signals) c from items order by name`);
  assert.deepEqual(rows, [
    { name: "a", signal_count: 0, signal_level: null, c: null },
    { name: "b", signal_count: 2, signal_level: "high", c: null },
    { name: "c", signal_count: null, signal_level: null, c: 1 },
  ]);
});
