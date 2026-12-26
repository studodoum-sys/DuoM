import assert from "node:assert/strict";
import { test } from "node:test";
import { addressKey, claudeApp } from "./claude-app.ts";

const npm = { registryType: "npm", identifier: "x", version: "1.0.0", transport: { type: "stdio" } };
const at = (...urls: string[]) => ({ name: "a/x", version: "1", remotes: urls.map((url) => ({ type: "streamable-http", url })) });

test("a server in Claude's own list opens its listing, however its address ends", () => {
  const way = claudeApp(at("https://mcp.notion.com/mcp/"), "Notion");
  assert.ok(way?.way === "listed" && /^https:\/\/claude\.ai\/directory\/[0-9a-f-]{36}$/.test(way.href));
  assert.equal(addressKey("https://MCP.notion.com/mcp"), "mcp.notion.com/mcp");
});

test("any other public address is handed over filled in, the newer transport first", () => {
  const way = claudeApp({ name: "a/x", version: "1", packages: [npm], remotes: [{ type: "sse", url: "https://a.example/sse" }, { type: "streamable-http", url: "https://a.example/mcp?k=1&b=2" }] }, "A & B");
  assert.ok(way?.way === "address" && way.i === 2);
  const u = new URL(way.href);
  assert.equal(u.origin + u.pathname, "https://claude.ai/customize/connectors");
  assert.deepEqual([u.searchParams.get("connectorName"), u.searchParams.get("connectorUrl")], ["A & B", "https://a.example/mcp?k=1&b=2"]);
});

test("an address Claude's cloud cannot call is not offered: the package on the computer is, or nothing", () => {
  for (const url of ["http://a.example/mcp", "https://a.example:8443/mcp", "https://{tenant}.example/mcp", "not an address"]) {
    assert.equal(claudeApp(at(url), "A"), null);
    assert.deepEqual(claudeApp({ ...at(url), packages: [npm] }, "A"), { way: "desktop", i: 0 });
  }
});
