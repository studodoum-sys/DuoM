# @duom/cli

Install MCP servers, agent skills, rules and stacks from [DuoM](https://duom.cloud) into your AI coding tool, checked for risk first, with a backup and undo.

```sh
npx @duom/cli add io.github.github/github-mcp-server --client claude-code
npx @duom/cli add skill/anthropics/skills/pdf --client cursor
npx @duom/cli add io.github.github/github-mcp-server rule/nextjs skill/anthropics/skills/pdf --client cursor
npx @duom/cli undo
npx @duom/cli check claude mcp add playwright npx @playwright/mcp@latest
npx @duom/cli audit
npx @duom/cli diff tavily-mcp@0.2.9
npx @duom/cli watch
```

Several names install as one bundle: one question, and one `undo` takes them all out.

Clients: Claude Code, Cursor, VS Code (Copilot), Codex, Gemini CLI, LM Studio, Grok.

- Before writing anything, `duom` shows the item's risk signals and asks; high ones always ask again unless you pass `--allow-high`.
- Your existing config is backed up to `~/.duom`. `undo` first shows what the last add put in and where, then takes out only that after you confirm (`--yes` skips the question).
- Skills are pinned to the commit DuoM checked and installed with their license.

## Before you install one (check)

Put `npx @duom/cli check` in front of the install command from any page: `claude mcp add`, `codex mcp add`, `gemini mcp add`, `code --add-mcp`, `npx`, `uvx`, `docker run`, or the server's address. Nothing is installed or run. It shows the server's risk signals and known vulnerabilities, says when its maker no longer supports the package, and prints the same command with a fixed version. An npm or PyPI package that DuoM does not list is still checked for known vulnerabilities in its newest version. The exit code is 1 when a high risk is found.

## Check what you already have (audit)

`duom audit` reads the MCP servers already set up in Claude Code, Claude Desktop, Cursor, VS Code, Windsurf, Gemini CLI, LM Studio, Codex and Grok Build (and this folder's project files), and shows for each one DuoM's risk signals, known vulnerabilities in the exact version you run, keys written in plain text, and versions that are not pinned. It changes nothing. Every problem is shown under the server that has it, with how to fix it; `--all` adds the command, DuoM page and notes of every server. Only package names, pinned versions and server addresses are sent to DuoM; an address that looks like it holds a personal token is not sent at all.

## See what an update changes (diff)

`npx @duom/cli diff tavily-mcp@0.2.9` compares that version of an npm package with the newest one; name a second version to compare with that instead, and write `pypi:mcp-server-fetch@2025.1.17` for a PyPI package. DuoM reads both versions without running them and lists what the newer one does that the older one did not, with file and line: addresses, settings, programs, files, install scripts, tools and their descriptions, a new publisher. What to look at first comes first. It exits with 1 when the newer version has a new high risk signal. Something it does not list can still happen: code that is put together while it runs, native programs and later downloads are not read.

## Hear only about new problems (watch)

`duom watch` adds one `SessionStart` hook to Claude Code's `settings.json`. When Claude Code starts, once a day per folder, it checks the same servers as `audit` and shows a message only for a problem it has not told you about. What is there when you turn it on counts as known. The hook runs a copy of these files in `~/.duom/watch`, which never downloads or updates itself, gives up silently after 4 seconds without an answer, and sends the same things as `audit`. `duom watch off` (or `undo`) takes out only that hook. Claude Code only for now.

## Let your agent find and use tools (duom-local)

`duom mcp` runs a local MCP server. Your agent can search the catalog, and start a server only after you approve it. Keys stay in `~/.duom/keys.env` and never pass through the agent.

Docs: https://duom.cloud/docs · Contact: studio.mcp.duom@gmail.com
