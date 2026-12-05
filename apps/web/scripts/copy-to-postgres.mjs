// One-off move of the local PGlite data and the icons in .data/icons into a Postgres database (Neon), before the first deploy.
// Run with the app stopped (PGlite allows one process), after `pnpm db:migrate` created the tables there:
//   DATABASE_URL=postgres://... pnpm copy-to-postgres
// Refuses to write into a database that already has items, so it can't double anything.
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import pg from "pg";
import sharp from "sharp";

// Parents before children (session, account and api_keys reference user).
const TABLES = ["items", "translations", "sync_runs", "requests", "user", "session", "account", "verification", "api_keys"];
const BATCH = 200;
const ICON_TYPES = { png: "image/png", jpg: "image/jpeg", gif: "image/gif", webp: "image/webp", ico: "image/x-icon", json: "application/json" };

// Same rule as shrinkIcon in lib/file-store.ts: larger than 128px is scaled to fit, same format.
async function shrink(body, ext) {
  if (!["png", "jpg", "webp"].includes(ext)) return body;
  try {
    const img = sharp(body, { limitInputPixels: 4096 * 4096 });
    const { width = 0, height = 0 } = await img.metadata();
    if (width <= 128 && height <= 128) return body;
    const r = img.resize(128, 128, { fit: "inside" });
    const out = await (ext === "png" ? r.png({ compressionLevel: 9, palette: true }) : ext === "jpg" ? r.jpeg({ quality: 82 }) : r.webp({ quality: 82 })).toBuffer();
    return out.length < body.length ? out : body;
  } catch {
    return body;
  }
}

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
    // Paged in primary-key order: unique, so no row is read twice or skipped (translations' key is name + lang).
    const key = (
      await src.query(
        "select a.attname from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = $1::regclass and i.indisprimary",
        [`"${table}"`],
      )
    ).rows.map((r) => `"${r.attname}"`).join(", ");
    let copied = 0;
    for (let off = 0; ; off += BATCH) {
      const batch = (await src.query(`select ${names} from "${table}" order by ${key} limit ${BATCH} offset ${off}`)).rows;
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
  // Icons: SVGs are never served (converted to PNG on the way in), so they stay behind.
  const dir = join(process.cwd(), ".data", "icons");
  const names = (await readdir(dir)).filter((f) => ICON_TYPES[f.split(".").pop()]);
  let bytes = 0;
  for (let i = 0; i < names.length; i += 100) {
    const values = [];
    const tuples = [];
    for (const f of names.slice(i, i + 100)) {
      const ext = f.split(".").pop();
      const body = await shrink(await readFile(join(dir, f)), ext);
      bytes += body.length;
      values.push(f, ICON_TYPES[ext], body);
      tuples.push(`($${values.length - 2}, $${values.length - 1}, $${values.length})`);
    }
    await dst.query(`insert into files (name, type, body) values ${tuples.join(", ")} on conflict (name) do update set type = excluded.type, body = excluded.body`, values);
    if ((i / 100) % 20 === 0) console.log(`icons: ${i + tuples.length}/${names.length}`);
  }
  console.log(`icons: ${names.length} stored, ${(bytes / 1e6).toFixed(0)} MB`);
  await dst.query("analyze");
  console.log("Done.");
} finally {
  await dst.end();
  await src.close();
}
