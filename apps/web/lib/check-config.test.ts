import { test } from "node:test";
import assert from "node:assert/strict";
import { checkServers, outgoing, readable, readPasted } from "./check-config.ts";

const names = (t: string) => readPasted(t).map((s) => s.name);

test("reads whole files and the pieces READMEs show", () => {
  assert.deepEqual(names('{"mcpServers":{"a":{"command":"npx","args":["-y","x"]}}}'), ["a"]);
  assert.deepEqual(names('{ // VS Code\n "servers":{"a":{"type":"http","url":"https://x.dev/mcp"},}}'), ["a"]);
  assert.deepEqual(names('{"a":{"command":"npx"},"b":{"url":"https://x.dev/mcp"}}'), ["a", "b"]);
  assert.deepEqual(names('"a": {"command":"npx"}'), ["a"]);
  assert.deepEqual(names('"mcpServers": {"a": {"command":"npx"}}'), ["a"]);
  assert.deepEqual(names('{"command":"npx","args":["x"]}'), ["server"]);
  assert.deepEqual(names('[mcp_servers.a]\ncommand = "npx"\nargs = ["x"]'), ["a"]);
  assert.deepEqual(names('{"projects":{"/p":{"mcpServers":{"a":{"command":"npx"}}}}}'), ["a"]);
});

test("no servers is empty; anything unreadable throws", () => {
  assert.deepEqual(names('{"theme":"dark"}'), []);
  for (const bad of ["hello", "", "[1]", '{"mcpServers":{"a":{"command":"npx","args":"x"}}}']) assert.ok(bad === "" ? !names(bad).length : throws(bad), bad);
});
const throws = (t: string) => {
  try {
    readPasted(t);
    return false;
  } catch {
    return true;
  }
};

const config = readPasted('{"mcpServers":{"old":{"command":"npx","args":["mcp-remote@0.1.15","https://x.dev/mcp"],"env":{"API_KEY":"abcd1234efgh5678"}},"mine":{"command":"node","args":["a.js","--token","hunter2hunter2"]}}}');

test("sends names, versions and addresses only, and puts each answer on its own server", async () => {
  let sent = "";
  const out = await checkServers(config, "web", async (_, init) => {
    sent = String(init?.body);
    return Response.json({ results: [{ version: null, vulns: null, item: { title: "X", version: "1.0.0", url: "https://duom.cloud/servers/a/x", signals: [] } }, { version: "0.1.15", vulns: ["GHSA-1"], item: null }] });
  });
  assert.deepEqual(JSON.parse(sent), { servers: [{ key: "url:x.dev/mcp" }, { key: "npm:mcp-remote", version: "0.1.15" }], from: "web" });
  assert.equal(outgoing(config, "web"), JSON.stringify(JSON.parse(sent), null, 2)); // the preview on the page is exactly what was sent
  assert.ok(!/abcd1234|hunter2/.test(sent));
  assert.deepEqual([out[0].state, out[0].href, out[0].signals[0].severity], ["listed", "/servers/a/x", "high"]);
  assert.equal(out[1].state, "local");
  assert.ok(!JSON.stringify(out).includes("abcd1234") && !JSON.stringify(out).includes("hunter2"));
});

test("a key pasted as plain text is a caution, as in the example on the page, and comes before notes", async () => {
  const [r] = await checkServers(readPasted('{"mcpServers":{"notes":{"command":"npx","args":["notes"],"env":{"NOTES_KEY":"abcd1234efgh5678"}}}}'), "web", async () => Response.json({ results: [{ version: null, vulns: null, item: null }] }));
  assert.deepEqual(r.signals.map((s) => [s.severity, s.evidence]), [["medium", "NOTES_KEY"], ["info", "npx notes"]]);
});

test("reads an install command or an address too, and tells it from a name", () => {
  assert.deepEqual(names("claude mcp add playwright npx @playwright/mcp@latest"), ["playwright"]);
  assert.deepEqual(names("npx -y x-mcp"), ["x-mcp"]);
  assert.deepEqual(names("https://mcp.linear.app/mcp"), ["mcp.linear.app"]);
  assert.deepEqual(["playwright", "github mcp", "", '{"theme":"dark"}'].map(readable), [false, false, false, false]);
  assert.deepEqual(["npx -y x-mcp", '{"a":{"command":"npx"}}'].map(readable), [true, true]);
});

test("a pasted command comes back with the checked version written in; a config, or a package its maker gave up on, does not", async () => {
  const ask = async (text: string, more: object) => {
    const [r] = await checkServers(readPasted(text), "web", async () => Response.json({ results: [{ version: null, vulns: null, item: null, ...more }] }), text);
    return r;
  };
  const listed = { item: { title: "X", version: "1.4.0", url: "https://duom.cloud/servers/a/x", signals: [] } };
  assert.equal((await ask("claude mcp add x npx x-mcp@latest", listed)).fixed, "claude mcp add x npx x-mcp@1.4.0");
  assert.equal((await ask('{"x":{"command":"npx","args":["x-mcp"]}}', listed)).fixed, undefined);
  const release = { version: "2.0.0", withdrawn: false, vulns: [], vulnLevel: null };
  const unlisted = await ask("npx x-mcp", { release });
  assert.deepEqual([unlisted.state, unlisted.fixed, unlisted.basis], ["unlisted", "npx x-mcp@2.0.0", { version: "2.0.0", pinned: false }]);
  const gone = await ask("npx x-mcp", { release: { ...release, withdrawn: true } });
  assert.deepEqual([gone.fixed, gone.signals[0].severity], [undefined, "medium"]);
});

test("no answer from DuoM is shown as not checked, not as clean", async () => {
  const out = await checkServers(config, "web", async () => new Response("{}", { status: 429 }));
  assert.equal(out[0].state, "failed");
});

test("says which version each package answer is about: the pinned one, or DuoM's newest when none is pinned", async () => {
  const two = readPasted('{"mcpServers":{"a":{"command":"npx","args":["-y","pkg-a"]},"b":{"command":"npx","args":["-y","pkg-b@2.0.0"]}}}');
  const out = await checkServers(two, "web", async () => Response.json({ results: [{ version: null, vulns: null, item: { title: "A", version: "1.4.0", url: "https://duom.cloud/servers/a", signals: [] } }, { version: "2.0.0", vulns: [], item: null }] }));
  assert.deepEqual(out.map((r) => r.basis), [{ version: "1.4.0", pinned: false }, { version: "2.0.0", pinned: true }]);
});
