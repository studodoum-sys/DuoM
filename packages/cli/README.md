# @duom/cli

[![npm version](https://img.shields.io/npm/v/%40duom%2Fcli)](https://www.npmjs.com/package/@duom/cli)
[![npm downloads a month](https://img.shields.io/npm/dm/%40duom%2Fcli?label=downloads)](https://www.npmjs.com/package/@duom/cli)
[![CI](https://github.com/studodoum-sys/DuoM/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/studodoum-sys/DuoM/actions/workflows/ci.yml)
[![Socket score](https://socket.dev/api/badge/npm/package/@duom/cli)](https://socket.dev/npm/package/@duom/cli)
[![License: AGPL-3.0](https://img.shields.io/github/license/studodoum-sys/DuoM?color=blue)](https://github.com/studodoum-sys/DuoM/blob/main/LICENSE)
[![DuoM risk signals](https://duom.cloud/badge/io.github.studodoum-sys/duom)](https://duom.cloud/servers/io.github.studodoum-sys/duom)

Install MCP servers, agent skills, rules and stacks from [DuoM](https://duom.cloud) into your AI coding tool, checked for risk first, with a backup and undo.

```sh
npx @duom/cli add io.github.github/github-mcp-server --client claude-code
npx @duom/cli add skill/anthropics/skills/pdf --client cursor
npx @duom/cli add io.github.github/github-mcp-server rule/nextjs skill/anthropics/skills/pdf --client cursor
npx @duom/cli undo
npx @duom/cli check claude mcp add playwright npx @playwright/mcp@latest
npx @duom/cli audit
npx @duom/cli fix
npx @duom/cli diff tavily-mcp@0.2.9
npx @duom/cli watch
```

Several names install as one bundle: one question, and one `undo` takes them all out.

Clients: Claude Code, Cursor, VS Code (Copilot), Codex, Antigravity, Gemini CLI, LM Studio, Grok.

- Before writing anything, `duom` shows the item's risk signals and asks; high ones always ask again unless you pass `--allow-high`.
- Your existing config is backed up to `~/.duom`. `undo` first shows what the last add or fix changed and where, then reverses it after you confirm (`--yes` skips the question).
- Skills are pinned to the commit DuoM checked and installed with their license.

## Before you install one (check)

Put `npx @duom/cli check` in front of the install command from any page: `claude mcp add`, `codex mcp add`, `agy mcp add`, `gemini mcp add`, `code --add-mcp`, `npx`, `uvx`, `docker run`, or the server's address. Nothing is installed or run. It shows the server's risk signals and known vulnerabilities, says when its maker no longer supports the package or when the version you wrote has been out for less than 7 days, and prints the same command with a fixed version: one that has been out for at least 7 days with no known problem, or a newer one when only that fixes a known problem. An npm or PyPI package that DuoM does not list is still checked for known vulnerabilities in its newest version. The exit code is 1 when a high risk is found.

## Change versions with known problems (fix)

Run `npx @duom/cli fix` to check the same files as audit. It shows each proposed change and its advisory, then asks once. Project files affect others who use the project too. Use `--yes` to skip the question.
Only pinned packages and mcp-remote with a known problem and a recommended replacement change. Ordinary updates, ranges, tags and malware stay untouched. Follow the removal advice for malware.
Restart the tools listed. Run `npx @duom/cli undo` to put the old arguments back together. Arguments you changed since are left alone.

## Check what you already have (audit)

`duom audit` reads the MCP servers already set up in Claude Code, Claude Desktop, Cursor, VS Code, Windsurf, Antigravity, Gemini CLI, LM Studio, Codex and Grok Build (and this folder's project files), and shows for each one DuoM's risk signals, known vulnerabilities in the exact version you run, keys written in plain text, folders opened too wide (your whole computer, your home folder or one with secret keys), and versions that are not pinned. It changes nothing. Every problem is shown under the server that has it, with how to fix it, and a version it tells you to change to follows the same 7-day rule; `--all` adds the command, DuoM page and notes of every server. A server started from a program you installed before (`npm install -g`, `uv tool`, a virtual environment, or `pipx` on Mac and Linux) is checked too from January 5, 2027, by that package's name and version. Until then audit and fix show which package it is and the command to check it. `fix` cannot change such a program, it tells you which version to install. Only package names, pinned versions and server addresses are sent to DuoM; an address that looks like it holds a personal token is not sent at all.

## See what an update changes (diff)

`npx @duom/cli diff tavily-mcp@0.2.9` compares that version of an npm package with the newest one; name a second version to compare with that instead, and write `pypi:mcp-server-fetch@2025.1.17` for a PyPI package. DuoM reads both versions without running them and lists what the newer one does that the older one did not, with file and line: addresses, settings, programs, files, install scripts, tools and their descriptions, a new publisher. What to look at first comes first. It exits with 1 when the newer version has a new high risk signal. Something it does not list can still happen: code that is put together while it runs, native programs and later downloads are not read.

## Hear only about new problems (watch)

`duom watch` adds one `SessionStart` hook to Claude Code's `settings.json`. When Claude Code starts, once a day per folder, it checks the same servers as `audit` and shows a message only for a problem it has not told you about. What is there when you turn it on counts as known. The hook runs a copy of these files in `~/.duom/watch`, which never downloads or updates itself, gives up silently after 4 seconds without an answer, and sends the same things as `audit`. `duom watch off` (or `undo`) takes out only that hook. Claude Code only for now.

## Let your agent find and use tools (duom-local)

`duom mcp` runs a local MCP server. Your agent can search the catalog, and start a server only after you approve it. Keys stay in `~/.duom/keys.env` and never pass through the agent.

Docs: https://duom.cloud/docs · Contact: studio.mcp.duom@gmail.com
