# duom-local gateway: find a tool, then use it in the same conversation

## Intent
Today an agent can search DUOM and write an MCP server into a client config, but the new tools appear only after the
client restarts. The owner wants the agent to find the MCP server it needs through DUOM and use it right away.

## Goals
- From `duom mcp` (the local stdio server), the agent can start a catalog MCP server and call its tools, mid-conversation.
- The user approves once per server, per session: the first time the agent wants a server, an approval window shows
  what will run (exact command or URL, pinned version), the keys it needs and its risk signals. After "yes", calls to
  that server need no further approval until `duom mcp` exits (the client session ends).
- Works in any MCP client: no restart, no reliance on dynamic tool-list support.

## Non-goals
- Running servers on DUOM's web server (cost, and it would be running strangers' code on our machines).
- Remembering approvals across sessions.
- Writing anything into client config files (that stays `install_item`).

## Anti-goals (a failure even if it works)
- Starting any server without an explicit approval in the client UI.
- API keys passing through the agent or the DUOM website.
- Unpinned versions (what was approved must be what runs).

## Approaches
1. **Proxy tools in duom-local (picked).** `use_server` approves and starts the server and returns its tool list;
   `call_tool` forwards a call. Works in every client because the tool set of duom-local never changes.
2. Same, but also register each started server's tools as duom-local tools and send `tools/list_changed`. Nicer names
   for the agent, but only for clients that support it; can be added later on top of 1.
3. Hosted gateway on the DUOM site. Rejected: runs third-party code on our servers and routes users' keys through us.

## Design
- New tools in `packages/cli/src/mcp.mjs`:
  - `use_server({ name, option? })`: fetches the install info (`installInfo(name)`), picks a launch option
    (default: the first one that can run here — remote HTTP, or a stdio command whose binary exists on PATH), shows the
    approval (MCP elicitation, same pattern as `install_item`, high signals need the explicit checkbox), then starts it
    and returns `{ server, tools: [{ name, description, inputSchema }] }`. Already running → returns the list, no prompt.
    Client without elicitation → refuses and says so (never runs without approval).
  - `call_tool({ server, tool, arguments })`: forwards to a started server; unknown/not-approved server → error telling
    the agent to call `use_server` first.
  - `stop_server({ server })`: closes one.
- Launch: stdio via the MCP SDK `StdioClientTransport` (command + args from the API, the `{name}` placeholders filled
  in); HTTP via `StreamableHTTPClientTransport` with the listed headers. Children are killed when duom-local exits.
- Keys: read from the user's environment or from `~/.duom/keys.env` (`NAME=value` lines), never asked through the
  agent (the MCP spec forbids asking for secrets with form elicitation). Missing keys → `use_server` does not start and
  tells the agent which names to ask the user to add to that file. The approval window lists key names, never values.
- Limits: tool results passed through as-is; per-call timeout 120 s; at most 5 servers running at once.

## Left to the builder
Option auto-pick details, error wording, test layout (follow `files.test.mjs`: node:test, a tiny fake stdio MCP
server as fixture).

## Known constraint
`duom mcp` runs via `npx duom@1`, which needs the npm publish the owner has not done yet; locally it runs from the repo
(`node packages/cli/bin/duom.mjs mcp` with `DUOM_API_URL=http://localhost:3100`).
