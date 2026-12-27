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
      vulns: key === "npm:pkg-0" || key === "npm:mcp-remote" ? ["GHSA-test"] : key.startsWith("npm:") ? [] : null,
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

// DuoM answers, but OSV, which it asks about exact versions, does not: vulns is null for a version it was asked about.
test("a version OSV did not answer about is named and asked again; what DuoM said meanwhile stays", async () => {
  const input = readPasted('{"a":{"command":"npx","args":["a@1.2.3"]},"b":{"command":"npx","args":["b"]},"c":{"command":"npx","args":["c@2.0.0"]},"d":{"command":"npx","args":["d@1.0.0"]},"e":{"url":"https://x.dev/mcp"}}');
  const item = { title: "C", version: "1.0.0", url: "https://duom.cloud/servers/x/c", signals: [{ ruleId: "meta.x", severity: "medium", message: "m", evidence: "e" }] };
  const requests: string[][] = [];
  const run = createCheck(input, "web", async (_, init) => {
    const { servers }: { servers: { key: string; version?: string }[] } = JSON.parse(String(init?.body));
    requests.push(servers.map((s) => s.key));
    if (requests.length === 2) return new Response("{}", { status: 503 });
    const up = requests.length === 3;
    return Response.json({ results: servers.map(({ key, version }) => ({
      key, version: version ?? null,
      vulns: version && up ? [] : null,
      release: key === "npm:b" ? { version: "3.0.0", withdrawn: false, vulns: up ? [] : null } : null,
      item: key === "npm:c" ? item : key === "npm:d" ? { ...item, signals: [] } : null,
    })) });
  });
  const said = (r: Awaited<ReturnType<typeof run>>) => r.checked.map((x) => [x.name, x.checked, x.missed ?? null, x.signals.filter((s) => s.severity === "medium").length]);
  const silent = [["a", "none", "a@1.2.3", 0], ["b", "none", "b@3.0.0", 0], ["c", "part", "c@2.0.0", 1], ["d", "full", null, 0], ["e", "none", null, 0]];
  const first = await run();
  assert.deepEqual([said(first), first.retryable], [silent, true]);
  const failed = await run(); // the second question gets no answer at all: nothing is lost
  assert.deepEqual([said(failed), failed.retryable], [silent, true]);
  const last = await run();
  assert.deepEqual(requests, [["npm:a", "npm:b", "npm:c", "npm:d", "url:x.dev/mcp"], ["npm:a", "npm:b", "npm:c"], ["npm:a", "npm:b", "npm:c"]]);
  assert.deepEqual([said(last), last.retryable], [[["a", "part", null, 0], ["b", "part", null, 0], ["c", "full", null, 1], ["d", "full", null, 0], ["e", "none", null, 0]], false]);
});
