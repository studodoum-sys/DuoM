# duom-local gateway Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** From `duom mcp`, an agent starts a catalog MCP server after one user approval and calls its tools in the same conversation.

**Architecture:** A new `packages/cli/src/gateway.mjs` turns an API `launch` into a runnable spec (keys filled from `~/.duom/keys.env` or the environment) and keeps running MCP client connections. `src/mcp.mjs` adds `use_server`, `call_tool`, `stop_server` on top, with approval by elicitation like `install_item`.

**Tech Stack:** Node ≥20 ESM, `@modelcontextprotocol/sdk` 1.32.2 (Client, StdioClientTransport, StreamableHTTPClientTransport, SSEClientTransport), node:test.

**Spec:** docs/superpowers/specs/2026-12-05-duom-local-gateway-design.md

## Global Constraints
- Nothing starts without an accepted elicitation; a client without elicitation gets a refusal.
- Key values never appear in tool results, approval text, or errors: names only.
- Only the launch's own `env` names (plus the SDK default environment) reach a child process.
- Per-call timeout 120 000 ms; at most 5 servers running.
- No new dependencies.

## Review Focus
- An option whose args still hold a `<hint>` placeholder (e.g. a folder path): must not run with the literal `<...>`; reported as needing a value.
- Two servers both needing `Authorization`: `<server-key>.Authorization` in keys.env wins over plain `Authorization`.
- `npx` on Windows: must spawn (SDK uses cross-spawn); verified in the manual run.
- Child processes left behind when duom-local exits: killed on `exit`.
- `call_tool` on a server never started: error telling the agent to call `use_server`.

---

### Task 1: gateway.mjs (resolve + connections)

**Files:** Create `packages/cli/src/gateway.mjs`, `packages/cli/src/gateway.test.mjs`, fixture `packages/cli/src/echo-fixture.test.mjs` (tiny stdio MCP server with one `echo` tool; `.test.mjs` keeps it out of the npm package). Modify `packages/cli/package.json` test script to run both test files.

**Interfaces (Produces):**
- `parseKeys(text: string) => Record<string,string>`: `NAME=value` lines, `#` comments, optional quotes.
- `loadKeys(home: string) => Record<string,string>`: `~/.duom/keys.env` if present, else `{}`.
- `resolveLaunch(launch, key: string, keys, env = process.env) => { ready: boolean, missing: string[], spec }`. Lookup order per name: `keys[key + "." + name]`, `keys[name]`, `env[name]`. stdio: `{name}` in args filled from the same lookup; any `<...>` arg → missing `"argument <...>"`. spec = `{ type:"stdio", command, args, env }` or `{ type, url, headers }`.
- `hasCommand(cmd) => boolean` (`where`/`which`).
- `class Gateway { start(id, spec) -> tools[]; call(id, tool, args) -> CallToolResult; stop(id); has(id); closeAll() }`, max 5, 120 s timeout.

- [ ] Tests: parseKeys basics; resolveLaunch fills `{token}`, scoped key wins, `<path>` reported missing, http headers; Gateway start fixture via `process.execPath` → tools include `echo`; call echo returns text; call on unknown id throws "use_server".
- [ ] Run `pnpm --filter duom test` → fail, implement, → pass. Commit.

### Task 2: tools in mcp.mjs + manual end-to-end

**Files:** Modify `packages/cli/src/mcp.mjs`, `bin/duom.mjs` usage text.

- `use_server({ name, option? })`: `installInfo(name)`; pick option (given index, else first ready whose command exists or is remote); none ready → text listing each option's missing items and where to add keys; already running → tools; else elicitation showing title, version, exact command/URL, key names, signals (high → explicit checkbox); start; return `{ server: name, tools }`.
- `call_tool({ server, tool, arguments })` → forwarded result. `stop_server({ server })`.
- [ ] Manual: SDK client script with elicitation auto-accept against `node bin/duom.mjs mcp` (DUOM_API_URL=http://localhost:3100): use a keyless npx server, list tools, call one. Commit.
