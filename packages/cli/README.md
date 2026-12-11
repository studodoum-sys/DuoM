# @duom/cli

Install MCP servers, agent skills, rules and stacks from [DuoM](https://duom.cloud) into your AI coding tool, checked for risk first, with a backup and undo.

```sh
npx @duom/cli@1.3 add io.github.github/github-mcp-server --client claude-code
npx @duom/cli@1.3 add skill/anthropics/skills/pdf --client cursor
npx @duom/cli@1.3 add io.github.github/github-mcp-server rule/nextjs skill/anthropics/skills/pdf --client cursor
npx @duom/cli@1.3 undo
```

Several names install as one bundle: one question, and one `undo` takes them all out.

Clients: Claude Code, Cursor, VS Code (Copilot), Codex, Gemini CLI, LM Studio, Grok.

- Before writing anything, `duom` shows the item's risk signals and asks; high ones always ask again unless you pass `--allow-high`.
- Your existing config is backed up to `~/.duom`; `undo` restores it.
- Skills are pinned to the commit DuoM checked and installed with their license.

## Let your agent find and use tools (duom-local)

`duom mcp` runs a local MCP server. Your agent can search the catalog, and start a server only after you approve it. Keys stay in `~/.duom/keys.env` and never pass through the agent.

Docs: https://duom.cloud/docs · Contact: studio.mcp.duom@gmail.com
