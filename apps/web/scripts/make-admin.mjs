// Makes an existing account super admin (or back to a user with --remove), by email.
// Production: DATABASE_URL=postgres://... pnpm make-admin you@example.com
// Local PGlite: run with the app stopped (PGlite allows one process): pnpm make-admin you@example.com
// Whoever can run this already owns the database, so no other check is needed.
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import pg from "pg";

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error("Usage: pnpm make-admin <email> [--remove]");
  process.exit(1);
}
const role = flag === "--remove" ? "user" : "super_admin";
const query = 'update "user" set role = $1 where lower(email) = lower($2) returning email';
let rows;
if (process.env.DATABASE_URL) {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  ({ rows } = await db.query(query, [role, email]));
  await db.end();
} else {
  const db = new PGlite(".data/pglite", { extensions: { pg_trgm } });
  ({ rows } = await db.query(query, [role, email]));
  await db.close();
}
console.log(rows.length ? `${email} is now ${role}.` : `No account with ${email}. Sign up on the site first.`);
process.exit(rows.length ? 0 : 1);
