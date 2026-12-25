# DuoM plugin

Check the MCP servers in a project for risks, and find new ones with their risks shown before you add them. It needs no account or key.

How to set it up: [DuoM docs](https://duom.cloud/docs#agents)

## Try it

- "Are the MCP servers in this project safe?"
- "Find an MCP server for PostgreSQL and compare the risk signals."
- "I just added an MCP server. Check it."

## What is inside

- **check-mcp** skill: reads the MCP configuration of the project and reports risk signals, known vulnerabilities, unpinned versions and keys written in plain text.
- **find-mcp** skill: compares servers for a job and links to the page of the one it recommends. You add it yourself.
- **duom** MCP server: DuoM's public catalog, read-only.

The plugin only reads and reports. It adds nothing, installs nothing and changes no files.

## What is sent

Package names, pinned versions and server addresses for a check, and your search words for a search. The skills say never to send secret values, headers or other arguments. DuoM counts requests per day and does not store what was checked or searched. [Privacy policy](https://duom.cloud/privacy)

Risk signals are things to read, not a safety guarantee. DuoM can't read the code of container images, binaries or servers that run on their maker's machines.

Questions and problems: [GitHub issues](https://github.com/studodoum-sys/DuoM/issues) or studio.mcp.duom@gmail.com. License: AGPL-3.0.
