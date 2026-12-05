// One-off move of the local PGlite data into a Postgres database (Neon), before the first deploy.
// Run with the app stopped (PGlite allows one process), after `pnpm db:migrate` created the tables there:
//   DATABASE_URL=postgres://... pnpm copy-to-postgres
// Refuses to write into a database that already has items, so it can't double anything.
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import pg from "pg";

// Parents before children (session, account and api_keys reference user).
const TABLES = ["items", "translations", "sync_runs", "requests", "user", "session", "account", "verification", "api_keys"];
const BATCH = 200;

if (!process.env.DATABASE_URL) {
  console.error("Set DATABASE_URL to the target Postgres database.");
  process.exit(1);
}
const src = new PGlite(".data/pglite", { extensions: { pg_trgm } });
const dst = new pg.Client({ connectionString: process.env.DATABASE_URL });
await dst.connect();
try {
  const { rows } = await dst.query("select count(*)::int n from items");
  if (rows[0].n > 0) throw new Error(`The target already has ${rows[0].n} items. Copy only into an empty, migrated database.`);
  for (const table of TABLES) {
    const cols = (
      await src.query("select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = $1 order by ordinal_position", [table])
    ).rows;
    const json = new Set(cols.filter((c) => c.data_type === "jsonb" || c.data_type === "json").map((c) => c.column_name));
    const names = cols.map((c) => `"${c.column_name}"`).join(", ");
    let copied = 0;
    for (let off = 0; ; off += BATCH) {
      const batch = (await src.query(`select ${names} from "${table}" order by 1 limit ${BATCH} offset ${off}`)).rows;
      if (!batch.length) break;
      const values = [];
      const tuples = batch.map((row) => `(${cols.map((c) => (values.push(json.has(c.column_name) && row[c.column_name] !== null ? JSON.stringify(row[c.column_name]) : row[c.column_name]), `$${values.length}`)).join(", ")})`);
      await dst.query(`insert into "${table}" (${names}) values ${tuples.join(", ")}`, values);
      copied += batch.length;
    }
    // serial ids: the next insert must not reuse a copied id
    if (cols.some((c) => c.column_name === "id" && c.data_type === "integer"))
      await dst.query(`select setval(pg_get_serial_sequence('"${table}"', 'id'), greatest((select max(id) from "${table}"), 1))`);
    const check = (await dst.query(`select count(*)::int n from "${table}"`)).rows[0].n;
    console.log(`${table}: ${copied} copied, ${check} in target`);
    if (check !== copied) throw new Error(`${table}: counts differ`);
  }
  await dst.query("analyze");
  console.log("Done.");
} finally {
  await dst.end();
  await src.close();
}
