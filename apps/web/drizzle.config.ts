import { defineConfig } from "drizzle-kit";

// `pnpm db:migrate` applies ./drizzle to DATABASE_URL (production Postgres); locally PGlite migrates itself.
export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
  ...(process.env.DATABASE_URL && { dbCredentials: { url: process.env.DATABASE_URL } }),
});
