import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { Gateway, parseKeys, resolveLaunch } from "./gateway.mjs";

test("parseKeys reads NAME=value lines, skips comments, strips quotes", () => {
  assert.deepEqual(parseKeys('# c\nA=1\n B = "two words" \n\nbad line\ngh.Authorization=Bearer x=y\n'), {
    A: "1",
    B: "two words",
    "gh.Authorization": "Bearer x=y",
  });
});

test("resolveLaunch fills {name} args and env, scoped key first, env last", () => {
  const launch = { type: "stdio", command: "docker", args: ["-e", "T={token}", "img"], env: ["GITHUB_TOKEN"], vars: [] };
  const r = resolveLaunch(launch, "gh", { token: "plain", "gh.token": "scoped" }, { GITHUB_TOKEN: "fromenv" });
  assert.equal(r.ready, true);
  assert.deepEqual(r.spec, { type: "stdio", command: "docker", args: ["-e", "T=scoped", "img"], env: { GITHUB_TOKEN: "fromenv" } });
});

test("resolveLaunch reports missing keys and <hint> args by name only", () => {
  const launch = { type: "stdio", command: "npx", args: ["-y", "fs@1", "<path dir>"], env: ["API_KEY"], vars: [] };
  const r = resolveLaunch(launch, "fs", {}, {});
  assert.equal(r.ready, false);
  assert.deepEqual(r.missing, ["API_KEY", "argument <path dir>"]);
});

test("resolveLaunch fills remote headers", () => {
  const launch = { type: "http", url: "https://x.test/mcp", headers: ["Authorization"], vars: [] };
  const r = resolveLaunch(launch, "gh", { Authorization: "Bearer a" }, {});
  assert.deepEqual(r.spec, { type: "http", url: "https://x.test/mcp", headers: { Authorization: "Bearer a" } });
});

test("Gateway starts a stdio server, calls its tool, passes only listed env", async () => {
  const gw = new Gateway();
  const fixture = fileURLToPath(new URL("./echo-fixture.test.mjs", import.meta.url));
  try {
    const tools = await gw.start("t/echo", { type: "stdio", command: process.execPath, args: [fixture], env: { ECHO_SECRET: "s" } });
    assert.deepEqual(tools.map((t) => t.name), ["echo"]);
    const out = await gw.call("t/echo", "echo", { text: "hi" });
    assert.equal(out.content[0].text, "hi (secret set)");
    await assert.rejects(gw.call("nope", "echo", {}), /use_server/);
  } finally {
    await gw.closeAll();
  }
});
