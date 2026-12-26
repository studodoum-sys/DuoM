import assert from "node:assert/strict";
import { test } from "node:test";
import { createCheck, readPasted } from "./check-config.ts";

test("retry only the missed mcp-remote lookup, keeping the address and earlier warnings", async () => {
  const servers = Object.fromEntries(Array.from({ length: 49 }, (_, i) => [`s${i}`, { command: "npx", args: [`pkg-${i}@1.0.0`] }]));
  const remote = { command: "npx", args: ["mcp-remote@0.1.15", "https://x.dev/mcp"], env: { API_KEY: "fake-secret-1234" } };
  const input = readPasted(JSON.stringify({ mcpServers: { ...servers, remote } }));
  const requests: string[][] = [];
  const run = createCheck(input, "web", async (_, init) => {
    const { servers }: { servers: { key: string; version?: string }[] } = JSON.parse(String(init?.body));
    requests.push(servers.map((s) => s.key));
    if (requests.length === 2) return new Response("{}", { status: 503 });
    return Response.json({ results: servers.map(({ key, version }) => ({
      key, version: version ?? null,
      vulns: key === "npm:pkg-0" || key === "npm:mcp-remote" ? ["GHSA-test"] : null,
      item: key.startsWith("url:") ? { title: "Remote", version: null, url: "https://duom.cloud/servers/x/y", signals: [] } : null,
    })) });
  });
  const first = await run();
  assert.equal(first.retryable, true);
  assert.equal(first.checked[0].signals[0].severity, "high");
  assert.equal(first.checked[49].checked, "part");
  const second = await run();
  assert.deepEqual(requests.map((r) => r.length), [50, 1, 1]);
  assert.deepEqual(requests[2], ["npm:mcp-remote"]);
  assert.equal(second.retryable, false);
  assert.deepEqual(second.checked[0], first.checked[0]);
  assert.equal(second.checked[49].checked, "full");
  assert.equal(second.checked[49].signals[0].ruleId, "local.remote-vuln");
  assert.doesNotMatch(JSON.stringify(second), /fake-secret/);
});

test("a relay advisory survives an unlisted destination without claiming a full check", async () => {
  const input = readPasted("npx mcp-remote@0.1.15 https://x.dev/mcp");
  const run = createCheck(input, "web", async () => Response.json({ results: [
    { version: null, vulns: null, item: null },
    { version: "0.1.15", vulns: ["GHSA-relay"], item: null },
  ] }));
  const { checked: [row], retryable } = await run();
  assert.deepEqual([row.checked, row.state, row.signals[0].ruleId, retryable], ["part", "unlisted", "local.remote-vuln", false]);
});

test("one malformed answer does not clear a neighbour's warning or cause it to be sent twice", async () => {
  const input = readPasted('{"a":{"command":"npx","args":["a@1.2.3"]},"b":{"command":"npx","args":["b"]}}');
  const requests: string[][] = [];
  const run = createCheck(input, "web", async (_, init) => {
    requests.push(JSON.parse(String(init?.body)).servers.map((s: { key: string }) => s.key));
    return Response.json({ results: requests.length === 1
      ? [{ version: "1.2.3", vulns: ["MAL-1"], item: null }, {}]
      : [{ version: null, vulns: null, item: null }] });
  });
  const first = await run();
  assert.equal(first.checked[0].signals[0].severity, "high");
  assert.equal(first.checked[1].state, "failed");
  const next = await run();
  assert.deepEqual(requests, [["npm:a", "npm:b"], ["npm:b"]]);
  assert.equal(next.retryable, false);
  assert.deepEqual(next.checked[0], first.checked[0]);
});

test("no retry for an unlisted answer or a local script", async () => {
  const input = readPasted('{"a":{"url":"https://x.dev/mcp"},"b":{"command":"node","args":["local.js"]}}');
  const run = createCheck(input, "web", async () => Response.json({ results: [{ version: null, vulns: null, item: null }] }));
  const { checked, retryable } = await run();
  assert.deepEqual(checked.map((r) => r.state), ["unlisted", "local"]);
  assert.equal(retryable, false);
});
