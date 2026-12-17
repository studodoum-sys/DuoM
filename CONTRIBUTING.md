# Contributing to DuoM

Thanks for helping. This file is for people who want to run DuoM themselves or change its code. To just use DuoM, see the [README](README.md).

Bug reports and suggestions are welcome: open an issue, or email [studio.mcp.duom@gmail.com](mailto:studio.mcp.duom@gmail.com).

## Run DuoM locally

Requirements: Node.js 20+, pnpm. PostgreSQL is optional.

```bash
git clone https://github.com/studodoum-sys/DuoM.git
cd DuoM
pnpm install
cp apps/web/.env.example apps/web/.env.local   # set SYNC_SECRET to a long random value
pnpm build
pnpm --filter @duom/web start                  # http://localhost:3000
```

Fill the catalog (repeat popularity until `remaining` is 0):
```bash
curl -X POST http://localhost:3000/api/internal/sync       -H "authorization: Bearer $SYNC_SECRET"
curl -X POST http://localhost:3000/api/internal/content    -H "authorization: Bearer $SYNC_SECRET"
curl -X POST http://localhost:3000/api/internal/popularity -H "authorization: Bearer $SYNC_SECRET"
```

Tests:
```bash
pnpm test
pnpm --filter @duom/cli test
```

Without `DATABASE_URL`, DuoM uses PGlite (embedded Postgres) in `apps/web/.data/`; only one process can open it at a time. Production uses Postgres (Supabase): run `pnpm --filter @duom/web db:migrate` before deploying a schema change.

## Environment variables

| Variable | Needed for |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The public URL of the site |
| `SYNC_SECRET` | The internal job endpoints (sync, content, popularity, icons, translate) |
| `DATABASE_URL` | Postgres for the catalog (Supabase); PGlite when unset |
| `ACCOUNTS_DATABASE_URL` | Separate Postgres for accounts, API keys and reports (Supabase); optional |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Icons in Cloudflare R2 instead of the database; optional |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Sign-in |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | GitHub and Google sign-in (optional) |
| `GITHUB_TOKEN` | GitHub stars for the popularity score (optional) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Translated descriptions (optional; default model `gemini-flash-lite-latest`) |
| `RESEND_API_KEY` + `EMAIL_FROM`, or `SMTP_USER` + `SMTP_PASS` | Email codes (optional) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile human check on sign-up (optional) |
| `SUPER_ADMIN_GITHUB_IDS`, `SUPER_ADMIN_EMAILS` | Who gets the admin page |

## Project structure

```
apps/web/            Next.js site, REST API and remote MCP
  db/schema.ts       Database schema
  lib/sync.ts        Official MCP Registry sync
  lib/vendors.ts     Official company servers
  lib/content/       Skills, stacks and rules
  lib/signals.ts     Risk signals
  lib/popularity.ts  Popularity score
  lib/install-config.ts, lib/item-install.ts   Install configs per client
packages/cli/        @duom/cli: installer and local MCP server
.github/workflows/   Daily catalog jobs
```

Deployed on Vercel: the catalog and the accounts in two separate Supabase Postgres projects, icons in Cloudflare R2; a daily GitHub Actions workflow runs sync, popularity, icons and translations.
