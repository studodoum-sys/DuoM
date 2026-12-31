import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { CLIENTS } from "./install-config.ts";
import { reviewers } from "./reviewer.ts";

test("the mark needs 50 different written reviews that are not hidden", async () => {
  const lite = new PGlite();
  const db = drizzle({ client: lite, casing: "snake_case" });
  await lite.exec("create table reviews (item text, user_id text, body text not null default '', hidden_at timestamptz)");
  const add = (who: string, n: number, body: string, hidden = "null") =>
    lite.exec(`insert into reviews select 's/' || i, '${who}', ${body}, ${hidden} from generate_series(1, ${n}) i`);
  await add("writer", 50, "'text ' || i");
  await add("short", 49, "'text ' || i");
  await add("stars-only", 60, "''");
  await add("same-text", 60, "'good'");
  await add("hidden", 49, "'text ' || i");
  await add("hidden", 5, "'rude ' || i", "now()");
  await add("not-asked", 60, "'text ' || i");
  assert.deepEqual([...(await reviewers(db as never, ["writer", "short", "stars-only", "same-text", "hidden"]))], ["writer"]);
  assert.equal((await reviewers(db as never, [])).size, 0);
});

test("every tool in the picker has a logo file", () => {
  assert.deepEqual(CLIENTS.filter((c) => !existsSync(new URL(`../public/clients/${c.id}.svg`, import.meta.url))).map((c) => c.id), []);
});
