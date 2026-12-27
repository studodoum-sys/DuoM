import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";

type Index = { name: string; bytes: number; valid: boolean };
const WORTH = 4_000_000;

// "_ccnew": the half-built copy a stopped rebuild leaves behind. It answers no search and is written to at every change.
export const tidySteps = (indexes: Index[]) => {
  const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;
  return [
    ...indexes.filter((i) => !i.valid && /_ccnew\d*$/.test(i.name)).map((i) => `drop index concurrently if exists ${quoted(i.name)}`),
    ...indexes.filter((i) => i.valid && i.bytes >= WORTH).sort((a, b) => a.bytes - b.bytes).map((i) => `reindex index concurrently ${quoted(i.name)}`),
  ];
};

// The weekly `tidy` job: the nightly jobs change nearly every row, and the catalog's indexes grew to three times their size in
// ten days (47 MB instead of 13, 2026-12-27) on a database that may hold 500 MB. Pages go on reading and writing meanwhile.
export async function tidyIndexes(db: Db) {
  const read = async () =>
    (await db.execute<Index>(sql`select c.relname as name, pg_relation_size(c.oid)::float8 as bytes, i.indisvalid as valid from pg_index i join pg_class c on c.oid = i.indexrelid where i.indrelid = 'items'::regclass`)).rows;
  const mb = (list: Index[]) => Math.round(list.reduce((a, i) => a + i.bytes, 0) / 1e6);
  const before = await read();
  const steps = tidySteps(before);
  for (const step of steps) await db.execute(sql.raw(step)); // one statement each: "concurrently" cannot run in a transaction
  return { steps: steps.length, before: mb(before), after: mb(await read()) };
}
