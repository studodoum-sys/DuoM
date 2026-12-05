// Makes an existing account super admin (or back to a user with --remove), by email.
// Run on the server, with the app stopped (PGlite allows one process): pnpm make-admin you@example.com
// Whoever can run this already owns the database, so no other check is needed.
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error("Usage: pnpm make-admin <email> [--remove]");
  process.exit(1);
}
const db = new PGlite(".data/pglite", { extensions: { pg_trgm } });
const role = flag === "--remove" ? "user" : "super_admin";
const r = await db.query("update \"user\" set role = $1 where lower(email) = lower($2) returning email", [role, email]);
console.log(r.rows.length ? `${email} is now ${role}.` : `No account with ${email}. Sign up on the site first.`);
await db.close();
process.exit(r.rows.length ? 0 : 1);
