<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/duom-wordmark-dark.png" />
    <img src="docs/images/duom-wordmark-light.png" alt="DuoM" width="200" />
  </picture>
</p>

<h3 align="center">Discover. Evaluate. Install.</h3>

<p align="center">
  Find MCP servers, agent skills, stacks and rules.<br />
  Check their risk signals before you install, or let your AI agent find and use them itself.
</p>

<p align="center">
  <a href="https://duom.cloud"><img src="https://img.shields.io/website?url=https%3A%2F%2Fduom.cloud&label=duom.cloud&style=flat-square" alt="Website" /></a>
  <a href="https://www.npmjs.com/package/@duom/cli"><img src="https://img.shields.io/npm/v/%40duom%2Fcli?style=flat-square&logo=npm&label=%40duom%2Fcli" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@duom/cli"><img src="https://img.shields.io/npm/dm/%40duom%2Fcli?style=flat-square&label=downloads" alt="npm downloads" /></a>
  <a href="https://github.com/studodoum-sys/DuoM/stargazers"><img src="https://img.shields.io/github/stars/studodoum-sys/DuoM?style=flat-square&logo=github" alt="GitHub stars" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/studodoum-sys/DuoM?style=flat-square" alt="License: AGPL-3.0" /></a>
  <a href="https://duom.cloud/docs#agents"><img src="https://img.shields.io/badge/MCP-remote%20%2B%20local-8A2BE2?style=flat-square" alt="MCP: remote + local" /></a>
  <a href="https://mcpservers.org/servers/studodoum-sys/duom"><img src="https://mcpservers.org/badge.svg" alt="Listed on mcpservers.org" height="20" /></a>
  <a href="https://duom.cloud/servers/io.github.studodoum-sys/duom"><img src="https://duom.cloud/badge/io.github.studodoum-sys/duom" alt="DuoM risk signals" height="20" /></a>
  <a href="https://x.com/official_duom"><img src="https://img.shields.io/badge/follow-%40official__duom-000000?style=flat-square&logo=x" alt="Follow on X" /></a>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a> · <a href="README.zh.md">中文</a>
</p>

<p align="center">
  <img src="docs/images/duom-demo-en.gif" alt="DuoM demo: search, check risk signals, install with one command" width="720" />
</p>

---

## What is DuoM?

AI coding agents like Claude Code, Cursor and Codex can do more when you give them add-ons. There are tens of thousands of add-ons, and some of them are risky. **DuoM helps you find them, check them and install them safely.**

**The problem**
- There are too many add-ons, spread over many websites.
- It is hard to tell which ones are risky.
- Installing one means editing config files by hand.

**What DuoM does**
1. **Find:** search every add-on in one place.
2. **Check:** see the warning signs before you install.
3. **Install:** one command puts it in the right place and backs up your files.

## Try it in 10 seconds

- **No install:** open [duom.cloud](https://duom.cloud) and search.
- **In a terminal**, add the Playwright browser tool to Claude Code:
  ```bash
  npx @duom/cli@1.3 add io.github.microsoft/playwright-mcp --client claude-code
  ```
- **Changed your mind?** `npx @duom/cli@1.3 undo` takes back the last install.

🌐 **Website:** https://duom.cloud · 📦 **CLI:** [`@duom/cli`](https://www.npmjs.com/package/@duom/cli) · 📖 **Docs:** https://duom.cloud/docs

## Screenshots

| MCP servers | Skills |
| --- | --- |
| ![MCP servers](docs/images/mcp.png) | ![Skills](docs/images/skills.png) |
| **Stacks** | **Rules** |
| ![Stacks](docs/images/stacks.png) | ![Rules](docs/images/rules.png) |

## What is in the catalog

| Type | What it is | Where it lands |
| --- | --- | --- |
| **MCP server** | An app for your agent. It lets the agent use GitHub, a database, a browser or Slack. | Your tool's MCP config file |
| **Skill** | A how-to note. The agent reads it when a task needs it (sometimes with scripts). | Your tool's skills folder |
| **Rule** | House rules for your code. The agent reads them on every task. | AGENTS.md, CLAUDE.md or GEMINI.md |
| **Stack** | A bundle: the servers, skills and rules one kind of project needs, e.g. Next.js + Supabase. | Each part in its own place |

## Features

### 🔎 One catalog
- About 50,000 MCP servers from the official MCP Registry, synced daily.
- 500+ agent skills from public GitHub repositories, imported only when their license allows it and pinned to the commit DuoM checked.
- Ready-made stacks and rule templates written by DuoM.
- **Official** mark for servers made by the company behind the product (GitHub, Stripe, Notion, Figma…). Official servers the registry lacks, such as Slack, Asana, HubSpot, Shopify, Higgsfield and Roblox Studio, are added from each company's own docs.

### 🛡️ Risk signals before you install
DuoM checks, among others:
- Versions that are not pinned, so each run can install different code.
- Secret keys written into the config, plain-HTTP connections, Docker access to your whole machine.
- Servers likely to pass text written by others (email, chat, web pages) to the agent, flagged higher when they can also send, delete or pay.
- In skills: hidden characters and comments, instructions to send secrets out, code downloaded and run.

**Risk signals are indicators, not a safety guarantee.** DuoM reads the package code of npm, PyPI and mcpb servers; Docker images, binaries and remote servers show "code not visible".

### 📊 Popularity score (0–100)
GitHub stars, npm and PyPI downloads, freshness and a verified domain, with the breakdown shown on every item.

### ⚡ One-command install
```bash
npx @duom/cli@1.3 add io.github.owner/repo --client cursor
npx @duom/cli@1.3 undo
```
The CLI checks the risk signals again, backs up every file it changes, and `remove` takes out exactly what it added.

### 🤖 For AI agents
Connect DuoM over MCP and your agent can search the catalog, read an item's risk signals, install it with your approval, and start an approved MCP server to call its tools. Server API keys stay in your local key file and never pass through the agent.

### 🌐 Four languages
English, 한국어, 日本語 and 中文 (`/ko`, `/ja`, `/zh`), with machine-translated descriptions.

## How it works

```mermaid
flowchart LR
    A[Search] --> B[Read risk signals]
    B --> C[Pick your tool]
    C --> D[Approve]
    D --> E[Installed, backed up]
    E --> F[Use it with your agent]
```

## Quick start

**Install an item** (MCP server, skill, rule or stack) in your project folder:
```bash
npx @duom/cli@1.3 add stack/nextjs-supabase --client claude-code
```

**Connect DuoM to your agent (local MCP)**, so it can find, install and use tools itself:
```bash
claude mcp add duom-local -- npx -y --prefer-online @duom/cli@1.3 mcp
```
Without an API key the agent sees MCP servers only; add a free [API key](https://duom.cloud/account/keys) with `-e DUOM_API_KEY=duom_live_...` to let it find and use skills, stacks and rules too. Every install and every server start asks for your approval. To skip the prompt for items without high risk signals, add `-e DUOM_AUTO_APPROVE=1`.

**Remote MCP (read-only):** `https://duom.cloud/mcp` with the tools `search_catalog`, `get_item` and `get_install_plan`. An [API key](https://duom.cloud/account/keys) is optional and raises the rate limit from 30 to 300 requests a minute.

<details>
<summary>Supported clients</summary>

| Client | `--client` |
| --- | --- |
| Claude Code | `claude-code` |
| Cursor | `cursor` |
| Codex | `codex` |
| Gemini CLI | `gemini` |
| VS Code (Copilot) | `vscode` |
| LM Studio | `lmstudio` |
| Grok | `grok` |

Skills and rules go only where each tool officially reads them; see [the docs](https://duom.cloud/docs) for every path.
</details>

**Also on Glama:** browse DuoM's tools, check its quality score and try it online in the MCP Inspector before installing.

<a href="https://glama.ai/mcp/servers/studodoum-sys/DuoM"><img width="380" height="200" src="https://glama.ai/mcp/servers/studodoum-sys/DuoM/badge" alt="DuoM MCP server on Glama" /></a>

## Security

Installing third-party tools carries risk. DuoM makes it visible before you install, but:
- No signals does not mean safe, and third-party code can change after it was checked.
- Remote servers run on their maker's machines, so their code can't be inspected.
- Read the permissions, commands and keys an item needs before you approve it.

Found a problem with an item? Use **Report** on its page.

---

## Development

<details>
<summary>Run DuoM locally</summary>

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

Without `DATABASE_URL`, DuoM uses PGlite (embedded Postgres) in `apps/web/.data/`; only one process can open it at a time. Production uses Postgres (Neon): run `pnpm --filter @duom/web db:migrate` before deploying a schema change.
</details>

<details>
<summary>Environment variables</summary>

| Variable | Needed for |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The public URL of the site |
| `SYNC_SECRET` | The internal job endpoints (sync, content, popularity, icons, translate) |
| `DATABASE_URL` | Postgres for the catalog (Neon); PGlite when unset |
| `ACCOUNTS_DATABASE_URL` | Separate Postgres for accounts, API keys and reports (Supabase); optional |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Icons in Cloudflare R2 instead of the database; optional |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Sign-in |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | GitHub and Google sign-in (optional) |
| `GITHUB_TOKEN` | GitHub stars for the popularity score (optional) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Translated descriptions (optional; default model `gemini-flash-lite-latest`) |
| `RESEND_API_KEY` + `EMAIL_FROM`, or `SMTP_USER` + `SMTP_PASS` | Email codes (optional) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile human check on sign-up (optional) |
| `SUPER_ADMIN_GITHUB_IDS`, `SUPER_ADMIN_EMAILS` | Who gets the admin page |
</details>

<details>
<summary>Project structure</summary>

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
</details>

Deployed on Vercel: the catalog in Neon Postgres, accounts and API keys in Supabase Postgres, icons in Cloudflare R2; a daily GitHub Actions workflow runs sync, popularity, icons and translations.

## Contributing

Bug reports and suggestions are welcome: open an issue, or email [studio.mcp.duom@gmail.com](mailto:studio.mcp.duom@gmail.com).

## License

[AGPL-3.0](LICENSE). You may use, change and share DuoM, commercially too. If you run a changed version as a service for others, you must publish its source under the same license.

---

<p align="center">
  <strong>DuoM — Discover. Evaluate. Install.</strong><br />
  <a href="https://duom.cloud">Website</a> · <a href="https://duom.cloud/docs">Docs</a> · <a href="https://www.npmjs.com/package/@duom/cli">npm</a> · <a href="https://x.com/official_duom">X</a>
</p>
