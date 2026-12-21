# @duom/cli

Install MCP servers, agent skills, rules and stacks from [DuoM](https://duom.cloud) into your AI coding tool, checked for risk first, with a backup and undo.

```sh
npx @duom/cli add io.github.github/github-mcp-server --client claude-code
npx @duom/cli add skill/anthropics/skills/pdf --client cursor
npx @duom/cli add io.github.github/github-mcp-server rule/nextjs skill/anthropics/skills/pdf --client cursor
npx @duom/cli undo
npx @duom/cli audit
```

Several names install as one bundle: one question, and one `undo` takes them all out.

Clients: Claude Code, Cursor, VS Code (Copilot), Codex, Gemini CLI, LM Studio, Grok.

- Before writing anything, `duom` shows the item's risk signals and asks; high ones always ask again unless you pass `--allow-high`.
- Your existing config is backed up to `~/.duom`. `undo` first shows what the last add put in and where, then takes out only that after you confirm (`--yes` skips the question).
- Skills are pinned to the commit DuoM checked and installed with their license.

## Check what you already have (audit)

`duom audit` reads the MCP servers already set up in Claude Code, Claude Desktop, Cursor, VS Code, Windsurf, Gemini CLI, LM Studio, Codex and Grok Build (and this folder's project files), and shows for each one DuoM's risk signals, known vulnerabilities in the exact version you run, keys written in plain text, and versions that are not pinned. It changes nothing. Every problem is shown under the server that has it, with how to fix it; `--all` adds the command, DuoM page and notes of every server. Only package names, pinned versions and server addresses are sent to DuoM; an address that looks like it holds a personal token is not sent at all.

## Let your agent find and use tools (duom-local)

`duom mcp` runs a local MCP server. Your agent can search the catalog, and start a server only after you approve it. Keys stay in `~/.duom/keys.env` and never pass through the agent.

Docs: https://duom.cloud/docs · Contact: studio.mcp.duom@gmail.com
