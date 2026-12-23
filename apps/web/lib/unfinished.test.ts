import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { dropUnfinished } from "./unfinished.ts";

test("dropUnfinished removes only a sign-up nobody confirmed or used", async () => {
  const db = drizzle({ client: new PGlite(), casing: "snake_case" });
  await db.execute(sql`create table "user" (id text primary key, email text unique, email_verified boolean)`);
  await db.execute(sql`create table session (id text, user_id text references "user"(id) on delete cascade)`);
  await db.execute(sql`create table account (id text, provider_id text, user_id text references "user"(id) on delete cascade)`);
  await db.execute(sql`insert into "user" values ('left', 'left@a.io', false), ('confirmed', 'confirmed@a.io', true), ('signedin', 'signedin@a.io', false), ('github', 'github@a.io', false), ('other', 'other@a.io', false)`);
  await db.execute(sql`insert into account select id, 'credential', id from "user"`);
  await db.execute(sql`insert into account values ('g', 'github', 'github')`);
  await db.execute(sql`insert into session values ('s', 'signedin')`);
  for (const e of ["Left@A.io", "confirmed@a.io", "signedin@a.io", "github@a.io", "nobody@a.io"]) await dropUnfinished(db as never, e);
  assert.deepEqual((await db.execute(sql`select id from "user" order by id`)).rows.map((r) => r.id), ["confirmed", "github", "other", "signedin"]);
  assert.equal((await db.execute(sql`select 1 from account where user_id = 'left'`)).rows.length, 0);
});
