// Runs catalog MCP servers for the local MCP server (mcp.mjs), so an agent can use one mid-conversation.
// Approval happens in mcp.mjs; this file only turns a launch into a process or connection and forwards calls.
// Key values stay on this machine: they come from ~/.duom/keys.env or the environment and are never returned.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

export const KEYS_FILE = "~/.duom/keys.env";
const MAX_RUNNING = 5;
const TIMEOUT = 120_000;

export function parseKeys(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*?)\s*$/);
    if (m && !line.trimStart().startsWith("#")) out[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  return out;
}

export const loadKeys = (home) => {
  const file = join(home, ".duom", "keys.env");
  return existsSync(file) ? parseKeys(readFileSync(file, "utf8")) : {};
};

// `key` scopes a value to one server ("github-mcp-server.Authorization"), for names two servers share.
export function resolveLaunch(launch, key, keys, env = process.env) {
  const missing = [];
  const get = (name) => {
    const v = keys[`${key}.${name}`] ?? keys[name] ?? env[name];
    if (v === undefined || v === "") missing.push(name);
    return v;
  };
  const pick = (names) => Object.fromEntries(names.map((n) => [n, get(n)]));
  if (launch.type === "stdio") {
    const envOut = pick(launch.env);
    const args = launch.args.map((a) => {
      const hint = a.match(/<[^>]+>/);
      if (hint) {
        missing.push(`argument ${hint[0]}`);
        return a;
      }
      return a.replace(/\{([\w.-]+)\}/g, (_, n) => get(n) ?? "");
    });
    return { ready: !missing.length, missing, spec: { type: "stdio", command: launch.command, args, env: envOut } };
  }
  const headers = pick(launch.headers);
  return { ready: !missing.length, missing, spec: { type: launch.type, url: launch.url, headers } };
}

export const hasCommand = (cmd) => spawnSync(process.platform === "win32" ? "where" : "which", [cmd], { stdio: "ignore" }).status === 0;

export class Gateway {
  #running = new Map(); // id -> { client, transport }

  has = (id) => this.#running.has(id);

  async start(id, spec) {
    if (this.#running.size >= MAX_RUNNING) throw new Error(`At most ${MAX_RUNNING} servers at once. Stop one with stop_server first.`);
    const transport =
      spec.type === "stdio"
        ? new StdioClientTransport({ command: spec.command, args: spec.args, env: spec.env, stderr: "ignore" })
        : spec.type === "sse"
          ? new SSEClientTransport(new URL(spec.url), { requestInit: { headers: spec.headers } })
          : new StreamableHTTPClientTransport(new URL(spec.url), { requestInit: { headers: spec.headers } });
    const client = new Client({ name: "duom-local", version: "1.0.0" });
    try {
      await client.connect(transport, { timeout: TIMEOUT });
      this.#running.set(id, { client, transport });
      return (await client.listTools(undefined, { timeout: TIMEOUT })).tools;
    } catch (e) {
      this.#running.delete(id);
      await client.close().catch(() => {});
      throw e;
    }
  }

  async tools(id) {
    return (await this.#get(id).client.listTools(undefined, { timeout: TIMEOUT })).tools;
  }

  call(id, tool, args) {
    try {
      return this.#get(id).client.callTool({ name: tool, arguments: args ?? {} }, undefined, { timeout: TIMEOUT });
    } catch (e) {
      return Promise.reject(e);
    }
  }

  async stop(id) {
    const r = this.#running.get(id);
    this.#running.delete(id);
    await r?.client.close().catch(() => {});
    return !!r;
  }

  closeAll = () => Promise.all([...this.#running.keys()].map((id) => this.stop(id)));

  // Synchronous, for process "exit": kill children that would otherwise outlive this process.
  killAll() {
    for (const { transport } of this.#running.values()) if (transport.pid) try { process.kill(transport.pid); } catch {}
  }

  #get(id) {
    const r = this.#running.get(id);
    if (!r) throw new Error(`${id} is not running. Call use_server with this name first.`);
    return r;
  }
}

// Tool pinning: what a server's tools looked like when the user first approved it, so a later change in a tool's
// description or input (the "rug pull") is shown as a diff and needs approval again.
const sig = (t) => JSON.stringify({ d: t.description ?? "", s: t.inputSchema ?? {} });
export function toolDiff(before, after) {
  const old = new Map(before.map((t) => [t.name, t])), now = new Map(after.map((t) => [t.name, t]));
  const lines = [];
  for (const [n, t] of now) {
    if (!old.has(n)) lines.push(`+ new tool ${n}: ${t.description ?? ""}`);
    else if (sig(old.get(n)) !== sig(t)) {
      const o = old.get(n);
      lines.push(`~ changed ${n}`);
      if ((o.description ?? "") !== (t.description ?? "")) lines.push(`    was: ${o.description ?? ""}`, `    now: ${t.description ?? ""}`);
      else lines.push("    input schema changed");
    }
  }
  for (const n of old.keys()) if (!now.has(n)) lines.push(`- removed tool ${n}`);
  return lines;
}
const pinFile = (home, id) => join(home, ".duom", "tools", `${id.replace(/[^\w.-]/g, "_")}.json`);
export function pinnedTools(home, id) {
  try {
    return JSON.parse(readFileSync(pinFile(home, id), "utf8"));
  } catch {
    return null;
  }
}
export function pinTools(home, id, tools) {
  const f = pinFile(home, id);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, JSON.stringify(tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })), null, 1));
}
