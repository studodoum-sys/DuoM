<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/duom-logo-on-dark.png" />
    <img src="docs/images/duom-logo-on-light.png" alt="DuoM" width="240" />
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

<p align="center"><sub>If DuoM is useful to you, please star this repo. It helps other people find it.</sub></p>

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
  npx @duom/cli add io.github.microsoft/playwright-mcp --client claude-code
  ```
- **Already have servers?** `npx @duom/cli audit` checks the MCP servers in your AI tools for risk signals and known vulnerabilities, without changing anything. To check without a terminal, open or paste your config at https://duom.cloud/check.
- **About to update one?** `npx @duom/cli diff tavily-mcp@0.2.9` shows what changed in the code since that version: new addresses, programs, files, tools and tool descriptions. Also at https://duom.cloud/compare.
- **About to install one?** Put `npx @duom/cli check` in front of the command from its page, such as `npx @duom/cli check claude mcp add playwright npx @playwright/mcp@latest`. It installs nothing and tells you about known vulnerabilities and packages their maker gave up on.
- **Want to hear about new problems?** `npx @duom/cli watch` checks once a day when Claude Code starts and speaks up only when something is new. `watch off` takes it out.
- **Changed your mind?** `npx @duom/cli undo` takes back the last install.

**Website:** https://duom.cloud · **CLI:** [`@duom/cli`](https://www.npmjs.com/package/@duom/cli) · **Docs:** https://duom.cloud/docs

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

### One catalog
- About 50,000 MCP servers from the official MCP Registry, synced every 6 hours.
- 500+ agent skills from public GitHub repositories, imported only when their license allows it and pinned to the commit DuoM checked.
- Ready-made stacks and rule templates written by DuoM.
- **Official** mark for servers made by the company behind the product (GitHub, Stripe, Notion, Figma…). Official servers the registry lacks, such as Slack, Asana, HubSpot, Shopify, Higgsfield and Roblox Studio, are added from each company's own docs.

### Risk signals before you install
DuoM checks, among others:
- Versions that are not pinned, so each run can install different code.
- Secret keys written into the config, plain-HTTP connections, Docker access to your whole machine.
- Servers likely to pass text written by others (email, chat, web pages) to the agent, flagged higher when they can also send, delete or pay.
- In skills: hidden characters and comments, instructions to send secrets out, code downloaded and run.

**Risk signals are indicators, not a safety guarantee.** DuoM reads the package code of npm, PyPI and mcpb servers; Docker images, binaries and remote servers show "code not visible".

### Popularity score (0–100)
GitHub stars, npm and PyPI downloads, freshness and a verified domain, with the breakdown shown on every item.

### One-command install
```bash
npx @duom/cli add io.github.owner/repo --client cursor
npx @duom/cli undo
```
The CLI checks the risk signals again, backs up every file it changes, and `remove` takes out exactly what it added.

### Check pull requests (GitHub Action)
DuoM Check reads the MCP config files in your repository when a pull request changes them. It marks risk signals, known vulnerabilities in the pinned versions and keys written in plain text on the lines they come from, and fails on a high signal. It needs no account or token.
```yaml
# .github/workflows/duom-check.yml
name: DuoM Check
on:
  pull_request:
    paths:
      - "**/.mcp.json"
      - "**/.cursor/mcp.json"
      - "**/.vscode/mcp.json"
      - "**/.gemini/settings.json"
      - "**/.codex/config.toml"
  schedule:
    - cron: "0 0 * * 1" # every Monday: also catches advisories published after the config last changed
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: studodoum-sys/DuoM@v1
```
The weekly run checks the same files again, so a vulnerability published after you pinned a version still fails the check, and GitHub emails you about the failed run. To change when it fails, add `with: { fail-on: medium }`, or `never` to only report. Only package names, pinned versions and server addresses are sent to DuoM. If DuoM can't be reached, the check warns and does not fail for servers it could not look up.

### For AI agents
Connect DuoM over MCP and your agent can search the catalog, read an item's risk signals, install it with your approval, and start an approved MCP server to call its tools. Server API keys stay in your local key file and never pass through the agent.

### Four languages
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
npx @duom/cli add stack/nextjs-supabase --client claude-code
```

**Add the plugin** (Claude Code or Codex, no account or key), then ask your agent "Are the MCP servers in this project safe?" or "Find an MCP server for PostgreSQL". In Claude, add it from [its page in the plugin directory](https://claude.ai/plugins/id/plugin_01RfcjikMUGDYvRnzXpgYLtY), or run:
```bash
# Claude Code
claude plugin marketplace add studodoum-sys/DuoM
claude plugin install duom@duom

# Codex
codex plugin marketplace add studodoum-sys/DuoM
codex plugin add duom@duom
```

**Connect DuoM to your agent (local MCP)**, so it can find, install and use tools itself:
```bash
claude mcp add duom-local -- npx -y --prefer-online @duom/cli@1.4 mcp
```
Without an API key the agent sees MCP servers only; add a free [API key](https://duom.cloud/account/keys) with `-e DUOM_API_KEY=duom_live_...` to let it find and use skills, stacks and rules too. Every install and every server start asks for your approval. To skip the prompt for items without high risk signals, add `-e DUOM_AUTO_APPROVE=1`.

**Remote MCP (read-only):** `https://duom.cloud/mcp` with the tools `search_catalog`, `get_item`, `get_install_plan` and `check_servers`. An [API key](https://duom.cloud/account/keys) is optional and raises the rate limit from 30 to 300 requests a minute.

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

## Contributing

Found a bug or have an idea? Open an [issue](https://github.com/studodoum-sys/DuoM/issues) or email [studio.mcp.duom@gmail.com](mailto:studio.mcp.duom@gmail.com). To run DuoM yourself or change its code, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[AGPL-3.0](LICENSE). You may use, change and share DuoM, commercially too. If you run a changed version as a service for others, you must publish its source under the same license.

---

<p align="center">
  <strong>DuoM — Discover. Evaluate. Install.</strong><br />
  <a href="https://duom.cloud">Website</a> · <a href="https://duom.cloud/docs">Docs</a> · <a href="https://www.npmjs.com/package/@duom/cli">npm</a> · <a href="https://x.com/official_duom">X</a>
</p>
