# DUOM

A catalog of MCP servers, skills, rules and ready-made stacks for coding agents: install into your tool with one command, checked for risk first. User docs: `/docs` on the running site.

## Running it

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local   # put a long random string in SYNC_SECRET
pnpm build && pnpm --filter @duom/web start     # port 3000; NEXT_PUBLIC_SITE_URL must match where the site is reached

# Sync the official MCP registry (the first run takes about 3 minutes; later runs fetch only what changed)
curl -X POST localhost:3000/api/internal/sync -H "authorization: Bearer $SYNC_SECRET"

# Popularity score (npm + PyPI downloads, GitHub stars if GITHUB_TOKEN is set, freshness, verified domain). Daily; repeat until remaining is 0
curl -X POST localhost:3000/api/internal/popularity -H "authorization: Bearer $SYNC_SECRET"

# Icons (most popular first, about 25 minutes for all of them; SVGs are drawn to PNG). Repeat until remaining is 0
curl -X POST localhost:3000/api/internal/icons -H "authorization: Bearer $SYNC_SECRET"
# One-off, for icon stores made before SVG conversion existed
curl -X POST "localhost:3000/api/internal/icons?convert-svg=1" -H "authorization: Bearer $SYNC_SECRET"

# Skills from lib/content/skill-sources.ts, then DUOM's rules and stacks (about 20 seconds). Run daily
curl -X POST localhost:3000/api/internal/content -H "authorization: Bearer $SYNC_SECRET"

pnpm test   # install configs, derivation, risk signals, skill import (tar, license, skill scan)
pnpm --filter duom test   # CLI: config writing, rule merge, block-only remove/undo, CLAUDE.md + AGENTS.md, skill paths
```

The local DB is PGlite (Postgres embedded in the app), stored in `apps/web/.data/`. Only one process can open it, so don't run two servers at once. Before deploying, swap the driver in `apps/web/db/client.ts` for Neon.

## Structure

- `apps/web/db/schema.ts`: one `items` table for every type (`type`: mcp, skill, stack, rule; agent, command and hook later). A new type only adds how it is filled in and how it installs
- `apps/web/lib/sync.ts`: official registry → MCP rows (latest versions only, incremental)
- `apps/web/lib/content/`: skill import from GitHub archives (pinned commit, license check, `skill-scan.ts` risk rules), rule templates, stacks
- `apps/web/lib/item-install.ts`: where skills and rules land for each client (`CLIENT_TARGETS`, each with the doc it was checked against; the docs page renders it)
- `apps/web/lib/derive.ts`, `signals.ts`, `categories.ts`: display title, maker, icon, auth, quality, category, metadata risk signals (computed at sync time)
- `apps/web/lib/popularity.ts`: popularity score 0-100 (formula in the file and at /docs#popularity)
- `apps/web/lib/install-config.ts`: server.json → configs for Claude Code, Cursor, VS Code, and Codex
- `apps/web/app/page.tsx`: search and filter (list and count are cached; the jobs above revalidate them), `app/servers/[...name]`: MCP detail, `app/item-page.tsx`: skill, stack and rule detail

## Sign-in, API keys, and agent access

- Sign-in: email + password works with no setup (no email verification yet). Google (`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, redirect `<BETTER_AUTH_URL>/api/auth/callback/google`) and GitHub OAuth are optional (Better Auth); each button shows only when its keys are set. Use separate OAuth apps for dev and prod. Create a GitHub OAuth app (callback `<BETTER_AUTH_URL>/api/auth/callback/github`) and set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. A GitHub numeric id in `SUPER_ADMIN_GITHUB_IDS` becomes super admin on first sign-in.
- Admin: `SUPER_ADMIN_EMAILS` (first Google sign-in with that Google-verified address, on an account not made with a password) or `SUPER_ADMIN_GITHUB_IDS` (first GitHub sign-in); or, with the app stopped, `pnpm --filter @duom/web make-admin <email>` (`--remove` to undo). Admins see `/admin` (reports and maker waitlist) and can change any server's icon.
- API keys: `/account/keys`. Format `duom_live_…`; only the SHA-256 hash is stored.
- REST: `/api/v1/items`, `/api/v1/items/{name}`, `/api/v1/install/{name}?client=` (`/api/v1/servers` is MCP only)
- Remote MCP: `/mcp` (Streamable HTTP; search_catalog, get_item, get_install_plan)
- CLI and local MCP: `packages/cli` (`duom add | remove | undo | mcp`; the local install_item tool asks the user first; use_server/call_tool run a catalog server for the agent after one approval per session, keys from ~/.duom/keys.env). Locally: `DUOM_API_URL=http://localhost:3000 node packages/cli/bin/duom.mjs`.
- Publishing the CLI: set `DEFAULT_API` in `packages/cli/src/api.mjs` to the production URL (`npm publish` refuses until then), then `cd packages/cli && npm publish`. Reserve `duom` (and consider `duom-cli`, `@duom` org) on npm first.

## Environment

- `NEXT_PUBLIC_SITE_URL`: the site's public address. Every absolute URL the site prints (docs, legal pages, API key examples) comes from it. Default for local runs: `http://localhost:3000`. Older `.env.local` files used `SITE_URL`: rename it.
- `SYNC_SECRET`: bearer token for the `/api/internal/*` jobs.
- `GITHUB_TOKEN` (optional): GitHub stars for the popularity score and higher GitHub API limits. Without it stars are left out of the score.
- Account emails (optional): `SMTP_USER` + `SMTP_PASS` (a Gmail address and its app password; `SMTP_HOST`/`SMTP_PORT` for another mailbox) or `RESEND_API_KEY` + `EMAIL_FROM` (Resend; `EMAIL_FROM` must be on a domain verified in Resend, `onboarding@resend.dev` only reaches your own Resend account). Sign-up never waits for mail. With either set, an account confirms its email by a 6-digit code before its first API key (Google/GitHub accounts come confirmed), and "Forgot password?" resets by code. Without them nothing is checked and the link is hidden.
- `GEMINI_API_KEY` (optional): machine-translates item descriptions into ko, ja and zh (Google AI Studio key; model `GEMINI_MODEL`, default `gemini-flash-lite-latest`). Pages translate what they show in the background; `POST /api/internal/translate?lang=ko` pre-translates the 40 most popular untranslated items per call. A translation is kept once made. To correct one by hand: `PUT /api/internal/translate` with `{"lang":"ko","items":[{"name":"…","text":"…"}]}`.
- `CONTACT_EMAIL` (optional): shown on the report page.
- Sign-in and admin variables: see below.

## Troubleshooting (self-hosting)

| Problem | Fix |
|---|---|
| CLI says `No DUOM site set` | The CLI has no production URL built in yet. Set `DUOM_API_URL` (for a local run: `http://localhost:3000`). |
| DB errors after a build | PGlite allows one process. Stop the server before `pnpm build`, and never run two servers on the same `.data/`. |

## Languages

Pages live under `app/[lang]`; `proxy.ts` picks the language from the `lang` cookie or the browser and rewrites, so URLs carry no language prefix. UI strings are in `lib/i18n` (en, ko, ja, zh); the docs have one file per language in `app/[lang]/docs/content`.

## Icons and READMEs

- Icon priority: maker upload → server.json icon → site favicon (website, or the domain namespace) → GitHub account image → colored initials tile. Fetched on the server, checked by content (32px minimum), and served from `/icons/<sha256>`. A third-party image never loads directly in the browser.
- An image shared by 5 or more different makers (a template's default favicon, for example) is dropped because it doesn't tell servers apart.
- Upload: on the detail page, a signed-in maker whose GitHub login matches `io.github.<login>/`, or an admin. PNG, JPEG or WebP, 1 MB or smaller.
- README: fetched from GitHub when the detail page is viewed and cached for a day. Raw HTML is sanitized.
