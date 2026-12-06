[![Website](https://img.shields.io/website?url=https%3A%2F%2Fduom.cloud&label=duom.cloud&style=flat-square)](https://duom.cloud) [![npm](https://img.shields.io/npm/v/%40duom%2Fcli?style=flat-square&logo=npm&label=%40duom%2Fcli)](https://www.npmjs.com/package/@duom/cli) [![npm downloads](https://img.shields.io/npm/dm/%40duom%2Fcli?style=flat-square&label=downloads)](https://www.npmjs.com/package/@duom/cli) [![License: AGPL-3.0](https://img.shields.io/github/license/studodoum-sys/DuoM?style=flat-square)](LICENSE) [![GitHub stars](https://img.shields.io/github/stars/studodoum-sys/DuoM?style=flat-square&logo=github)](https://github.com/studodoum-sys/DuoM/stargazers) [![MCP](https://img.shields.io/badge/MCP-remote%20%2B%20local-8A2BE2?style=flat-square)](https://duom.cloud/docs#agents) [![X](https://img.shields.io/badge/follow-%40official__duom-000000?style=flat-square&logo=x)](https://x.com/official_duom)

**English** · [한국어](README.ko.md) · [日本語](README.ja.md) · [中文](README.zh.md)

# DuoM
**Find MCP servers and agent skills, check their risk signals, and install them with one command. Or let your AI agent find and use them itself.**

🌐 https://duom.cloud · 📦 [`@duom/cli`](https://www.npmjs.com/package/@duom/cli)

## What it does

- **Search** about 50,000 MCP servers from the official MCP registry and 500+ agent skills (SKILL.md), plus ready-made stacks and rule templates. Synced daily.
- **Risk signals before you install**: does it need secrets, is it remote-only so its code can't be checked, does a skill hide instructions or dangerous commands. These are signals to read, not a safety guarantee.
- **Popularity score** (0-100) from GitHub stars, npm/PyPI downloads, freshness and a verified domain, with the breakdown shown.
- **One-command install** for Claude Code, Cursor, Codex, Gemini CLI, VS Code (Copilot), LM Studio and Grok. It checks again before writing, backs up your config, and can be undone.
- **Your agent finds and uses tools itself**: connect DuoM once and your agent can search the catalog mid-task, ask you to approve a server, then start it and use its tools right away. Server API keys stay in a local file and never pass through the agent.
- English, Korean, Japanese and Chinese.

## Quick start

```bash
# Install an item (the name is shown on its DuoM page)
npx @duom/cli add io.github.owner/repo --client claude-code

# Undo the last install
npx @duom/cli undo

# Let your agent search DuoM and use servers itself (Claude Code)
claude mcp add duom-local -- npx -y @duom/cli@1 mcp
```

- Remote, read-only MCP (search and install plans): `https://duom.cloud/mcp`
- An API key (from your account page) is optional and only raises rate limits: set `DUOM_API_KEY`.
- Full guide: https://duom.cloud/docs

## License

[AGPL-3.0](LICENSE). You may use, change and share this code, including commercially. If you run a changed version as a service for others, you must publish your changed source under the same license.

## Contact

studo.doum@gmail.com · Report a problem with an item: the "Report" link on its page.

---

# Development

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

# Skills from lib/content/skill-sources.ts, then DuoM's rules and stacks (about 20 seconds). Run daily
curl -X POST localhost:3000/api/internal/content -H "authorization: Bearer $SYNC_SECRET"

pnpm test   # install configs, derivation, risk signals, skill import (tar, license, skill scan)
pnpm --filter @duom/cli test   # CLI: config writing, rule merge, block-only remove/undo, CLAUDE.md + AGENTS.md, skill paths
```

Without `DATABASE_URL` the DB is PGlite (Postgres embedded in the app), stored in `apps/web/.data/`. Only one process can open it, so don't run two servers at once. With `DATABASE_URL` set (production: Neon) it uses that Postgres; apply migrations with `pnpm db:migrate` before deploying a schema change.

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

- Sign-in: email + password works with no setup. Google (`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, redirect `<BETTER_AUTH_URL>/api/auth/callback/google`) and GitHub OAuth are optional (Better Auth); each button shows only when its keys are set. Use separate OAuth apps for dev and prod. Create a GitHub OAuth app (callback `<BETTER_AUTH_URL>/api/auth/callback/github`) and set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. A GitHub numeric id in `SUPER_ADMIN_GITHUB_IDS` becomes super admin on first sign-in.
- Admin: `SUPER_ADMIN_EMAILS` (first Google sign-in with that Google-verified address, on an account not made with a password) or `SUPER_ADMIN_GITHUB_IDS` (first GitHub sign-in); or, with the app stopped, `pnpm --filter @duom/web make-admin <email>` (`--remove` to undo). Admins see `/admin` (reports and maker waitlist) and can change any server's icon.
- API keys: `/account/keys`. Format `duom_live_…`; only the SHA-256 hash is stored.
- REST: `/api/v1/items`, `/api/v1/items/{name}`, `/api/v1/install/{name}?client=` (`/api/v1/servers` is MCP only)
- Remote MCP: `/mcp` (Streamable HTTP; search_catalog, get_item, get_install_plan)
- CLI and local MCP: `packages/cli` (`duom add | remove | undo | mcp`; the local install_item tool asks the user first; use_server/call_tool run a catalog server for the agent after one approval per session, keys from ~/.duom/keys.env). Locally: `DUOM_API_URL=http://localhost:3000 node packages/cli/bin/duom.mjs`.
- The CLI is published as [`@duom/cli`](https://www.npmjs.com/package/@duom/cli). `DEFAULT_API` in `packages/cli/src/api.mjs` is the Vercel URL on purpose: if a domain ever lapsed, a new owner could not answer installed CLIs. Release: bump the version in `packages/cli/package.json`, then `cd packages/cli && npm publish`.

## Environment

- `NEXT_PUBLIC_SITE_URL`: the site's public address. Every absolute URL the site prints (docs, legal pages, API key examples) comes from it. Default for local runs: `http://localhost:3000`. Older `.env.local` files used `SITE_URL`: rename it.
- `SYNC_SECRET`: bearer token for the `/api/internal/*` jobs.
- `GITHUB_TOKEN` (optional): GitHub stars for the popularity score and higher GitHub API limits. Without it stars are left out of the score.
- Account emails (optional): `SMTP_USER` + `SMTP_PASS` (a Gmail address and its app password; `SMTP_HOST`/`SMTP_PORT` for another mailbox) or `RESEND_API_KEY` + `EMAIL_FROM` (Resend; `EMAIL_FROM` must be on a domain verified in Resend, `onboarding@resend.dev` only reaches your own Resend account). Sign-up never waits for mail. With either set, an account confirms its email by a 6-digit code before its first API key (Google/GitHub accounts come confirmed), and "Forgot password?" resets by code. Without them, accounts with an unconfirmed email cannot create API keys (the keys page says so) and the reset link is hidden.
- `GEMINI_API_KEY` (optional): machine-translates item descriptions into ko, ja and zh (Google AI Studio key; model `GEMINI_MODEL`, default `gemini-flash-lite-latest`). Pages translate what they show in the background; `POST /api/internal/translate?lang=ko` pre-translates the 40 most popular untranslated items per call. A translation is kept once made. To correct one by hand: `PUT /api/internal/translate` with `{"lang":"ko","items":[{"name":"…","text":"…"}]}`.
- `CONTACT_EMAIL` (optional): shown on the report page. The public contact in the footer and legal pages is `CONTACT_EMAIL` in `lib/site.ts`.

## Troubleshooting (self-hosting)

| Problem | Fix |
|---|---|
| CLI talks to the hosted site | Set `DUOM_API_URL` to your own site (for a local run: `http://localhost:3000`). |
| DB errors after a build | PGlite allows one process. Stop the server before `pnpm build`, and never run two servers on the same `.data/`. |

## Languages

Pages live under `app/[lang]`; `proxy.ts` picks the language from the `lang` cookie or the browser and rewrites, so URLs carry no language prefix. UI strings are in `lib/i18n` (en, ko, ja, zh); the docs have one file per language in `app/[lang]/docs/content`.

## Icons and READMEs

- Icon priority: maker upload → server.json icon → site favicon (website, or the domain namespace) → GitHub account image → colored initials tile. Fetched on the server, checked by content (32px minimum), and served from `/icons/<sha256>`. A third-party image never loads directly in the browser.
- An image shared by 5 or more different makers (a template's default favicon, for example) is dropped because it doesn't tell servers apart.
- Upload: on the detail page, a signed-in maker whose GitHub login matches `io.github.<login>/`, or an admin. PNG, JPEG or WebP, 1 MB or smaller.
- README: fetched from GitHub when the detail page is viewed and cached for a day. Raw HTML is sanitized.

## Deployment

- Vercel (functions pinned to `sin1` in `vercel.json`, next to the Neon database) with `DATABASE_URL` and the variables above.
- Daily jobs: `.github/workflows/jobs.yml` calls the `/api/internal/*` jobs at 03:00 KST. Repository secrets: `DUOM_URL` (the deployment's `*.vercel.app` address) and `SYNC_SECRET` (the same value as on Vercel). Run it once by hand from the Actions tab after setting them.
