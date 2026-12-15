# DuoM plugin

Check the MCP servers in a project for risks, and find new ones with their risks shown before you install. It works in Claude Code and Codex, and needs no account or key.

## Install

Claude Code:

```bash
claude plugin marketplace add studodoum-sys/DuoM
claude plugin install duom@duom
```

Codex:

```bash
codex plugin marketplace add studodoum-sys/DuoM
codex plugin add duom@duom
```

Start a new session after installing.

## Try it

- "Are the MCP servers in this project safe?"
- "Find an MCP server for PostgreSQL and compare the risk signals."
- "I just added a server to .mcp.json. Check it."

## What is inside

- **check-mcp** skill: reads the project's MCP config files and reports risk signals, known vulnerabilities, unpinned versions and keys written in plain text.
- **find-mcp** skill: compares servers for a job and shows the exact change before anything is added.
- **duom** MCP server: `https://duom.cloud/mcp`, read-only. It never touches your computer.

## What is sent

Package names, pinned versions and server addresses for a check, and your search words for a search. The skills tell the agent never to send environment values, headers or other arguments. DuoM counts requests per day and does not store what was checked or searched. [Privacy policy](https://duom.cloud/privacy)

Risk signals are things to read, not a safety guarantee. DuoM can't read the code of Docker images, binaries or servers that run on their maker's machines.

Questions and problems: [GitHub issues](https://github.com/studodoum-sys/DuoM/issues) or studio.mcp.duom@gmail.com. License: AGPL-3.0.
