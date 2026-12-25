---
name: check-mcp
description: Checks the MCP servers set up in a project for risk signals, known vulnerabilities, unpinned versions and keys written in plain text. Use when the user asks whether their MCP servers or MCP configuration are safe, wants an MCP audit, or has just added or changed an MCP server.
---

# Check MCP servers

1. Read the MCP configuration of this project. Look for the project-level configuration of every coding tool and editor, not only the one in use: a project can have several. If there is none, say so. Configurations in the user's home folder often hold keys, so leave them closed and point the user to the Check page on DuoM's website, where they can paste one and it stays in their browser.
2. For each server, note the package it runs or the address it connects to, and the exact version. A server reached through a bridge package has both: the bridge with its version, and the address. A local script or binary has neither: list it as "local code, not checked".
3. Call `check_servers` with those packages, addresses and versions. Send nothing else from the configuration: no secret values, headers, query strings or other arguments. If an address has a token or personal id in it, leave that server out and say why.
4. Also look for these in the configuration yourself:
   - no exact version (the latest one, a range or nothing): each start can run different code
   - an address without encryption, unless it is on this computer
   - a key or token written as plain text: give its name and line, never the value
   - a container given control of the host, full privileges or the home folder
5. Report the servers with problems first, most serious first. For each one give the file, what was found, the evidence and one concrete fix. Then list in one line the servers where nothing was found.
6. Say clearly which servers were not in the catalog or could not be looked up. Nothing found does not mean a server is safe.

This skill only reads and reports. Leave every change to a file to the user.
