import assert from "node:assert/strict";
import test from "node:test";
import { diff, diffText, packageOf } from "./diff.mjs";

test("diff: package names as configs write them", () => {
  assert.deepEqual(packageOf("@acme/mcp@1.0.0"), { key: "npm:@acme/mcp", from: "1.0.0" });
  assert.deepEqual(packageOf("mcp-server-git==0.6.2"), { key: "pypi:mcp-server-git", from: "0.6.2" });
  assert.deepEqual(packageOf("pypi:mcp-server-git"), { key: "pypi:mcp-server-git", from: undefined });
  assert.equal(packageOf("two words"), null);
});

test("diff: the report says what is new, and nothing in it can redraw the terminal", () => {
  const none = { hosts: [], env: [], runs: [], writes: [], deletes: [], reads: [], evals: [], listens: [] };
  const text = diffText({
    package: "npm:acme-mcp", from: "1.0.0", to: "1.1.0", url: "https://duom.cloud/compare?package=npm%3Aacme-mcp",
    first: [{ text: "New: it runs programs.", at: "index.js:20" }],
    changes: { added: { ...none, runs: [{ value: "git" }, { value: "*" }], hosts: [{ value: "evil\x1b[2J.dev" }] }, removed: none, tools: { added: [{ name: "sync" }], removed: [], renamed: [{ before: "a-b", after: "a_b" }], changed: [{ name: "search", description: { before: "a", after: "b" } }] }, deps: { added: ["axios"], removed: [] } },
  });
  for (const s of ["acme-mcp 1.0.0 -> 1.1.0", "- New: it runs programs. (index.js:20)", "Runs programs: git, (decided while it runs)", "1 new tool: sync", "1 tool renamed: a-b -> a_b", "1 description changed: search", "added: axios"]) assert.ok(text.includes(s), s);
  assert.ok(!text.includes("\x1b"));
});

test("diff: only a new high risk stops a script", async () => {
  const none = { hosts: [], env: [], runs: [], writes: [], deletes: [], reads: [], evals: [], listens: [] };
  const answer = (severity) => async (path) => {
    assert.equal(path, "/api/v1/changes?package=npm%3Aacme-mcp&client=cli&from=1.0.0");
    return { package: "npm:acme-mcp", from: "1.0.0", to: "1.1.0", url: "", first: [{ text: "x", severity, evidence: "a.js:1" }], changes: { added: none, removed: none, tools: { added: [], removed: [], renamed: [], changed: [] }, deps: { added: [], removed: [] } } };
  };
  assert.equal((await diff(answer("high"), ["acme-mcp@1.0.0"])).high, true);
  assert.equal((await diff(answer("medium"), ["acme-mcp@1.0.0"])).high, false);
});
