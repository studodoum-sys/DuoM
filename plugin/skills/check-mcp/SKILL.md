---
name: check-mcp
description: Checks the MCP servers set up in a project for risk signals, known vulnerabilities, unpinned versions and keys written in plain text. Use when the user asks whether their MCP servers or MCP config are safe, wants an MCP audit, or has just added or changed an MCP server.
---

# Check MCP servers

1. Read the MCP config files this project has: `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, `.gemini/settings.json`, `.codex/config.toml`. If it has none, say so. Configs in the user's home folder often hold keys, so leave them closed and point the user to https://duom.cloud/check, where they can paste one and it stays in their browser.
2. For each server, work out its key:
   - `npx`, `bunx`, `pnpm dlx`: `npm:<package>`, with the version after the last `@` as `version`
   - `uvx`, `pipx run`: `pypi:<package>`, with the version after `==` or `@` as `version`
   - `docker run`: `oci:<image without its tag>`
   - a server with a `url`: `url:<host/path>`
   - `npx mcp-remote <address>`: two keys, `npm:mcp-remote` with its version and `url:<host/path>` of the address
   - a local script or binary has no key: list it as "local code, not checked"
3. Call `check_servers` with those keys and versions. Send nothing else from the config: no environment values, headers, query strings or other arguments. If an address has a token or personal id in its path, leave that server out and say why.
4. Also look for these in the config yourself:
   - no exact version (`@latest`, a range or nothing): each start can run different code
   - `http://` to anything but localhost
   - a key or token written as plain text instead of a variable: name the variable and the line, never the value
   - a Docker container given `/var/run/docker.sock`, `--privileged` or the home folder
5. Report the servers with problems first, most serious first. For each one give the file, what was found, the evidence and one concrete fix. Then list in one line the servers where nothing was found.
6. Say clearly which servers were not in the catalog or could not be looked up. Nothing found does not mean a server is safe.

Change a config only after the user agrees to the exact change.
