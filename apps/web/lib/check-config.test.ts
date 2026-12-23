import { test } from "node:test";
import assert from "node:assert/strict";
import { report } from "../../../packages/cli/src/audit.mjs";
import { identify } from "../../../packages/cli/src/mcp-config.mjs";
import { checkServers, outgoing, pinRows, readable, readPasted, withPins, type Checked } from "./check-config.ts";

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

test("a home folder opened to a server is a caution, and the folder is never sent", async () => {
  let sent = "";
  const [r] = await checkServers(readPasted("npx -y files-mcp@1.0.0 /Users/me"), "web", async (_, init) => {
    sent = String(init?.body);
    return Response.json({ results: [{ version: "1.0.0", vulns: [], item: null }] });
  });
  assert.deepEqual(r.signals.map((s) => [s.severity, s.evidence]), [["medium", "/Users/me"]]);
  assert.ok(!sent.includes("Users"));
});

test("reads an install command or an address too, and tells it from a name", () => {
  assert.deepEqual(names("claude mcp add playwright npx @playwright/mcp@latest"), ["playwright"]);
  assert.deepEqual(names("npx -y x-mcp"), ["x-mcp"]);
  assert.deepEqual(names("https://mcp.linear.app/mcp"), ["mcp.linear.app"]);
  assert.deepEqual(["playwright", "github mcp", "", '{"theme":"dark"}'].map(readable), [false, false, false, false]);
  assert.deepEqual(["npx -y x-mcp", '{"a":{"command":"npx"}}'].map(readable), [true, true]);
});

const listed = (version: string | null, vulns: string[] | null, signals: object[] = []) => ({ version, vulns, item: { title: "X", version: "1.0.0", url: "https://duom.cloud/servers/a/x", signals } });
const pinned = async (text: string, answers: object[], pins: Record<string, string>) => {
  const checked = await checkServers(readPasted(text), "web", async () => Response.json({ results: answers }));
  const rows = await pinRows(checked, async (_, init) => {
    const { servers }: { servers: { key: string }[] } = JSON.parse(String(init?.body));
    return Response.json({ results: servers.map(({ key }) => (pins[key] ? { state: "ok", pin: { version: pins[key], at: 1, newest: "9.9.9", newestAt: 2, why: "wait" } } : { state: "none" })) });
  });
  return { rows, text: withPins(text, rows) };
};

test("pinning changes the versions and not one other character", async () => {
  const none = listed(null, null);
  const json = `{
  // my servers, don't touch
  "mcpServers": {
    "x-mcp": { "command": "npx", "args": ["-y", "x-mcp@latest"], "env": { "NAME": "x-mcp@latest", "API_KEY": "abcd1234efgh5678" }, },
    "py":    { "args": ["--from", "a_py[all]", "a_py"], "command": "uvx" },
  }
}`;
  const out = await pinned(json, [none, none], { "npm:x-mcp": "1.4.0", "pypi:a-py": "2.0" });
  assert.equal(out.text, json.replace('"-y", "x-mcp@latest"', '"-y", "x-mcp@1.4.0"').replace("a_py[all]", "a_py[all]==2.0"));
  const twice = '{"a":{"command":"uvx","args":["--from","foo","foo"]},"b":{"command":"npx","args":["foo"]}}';
  assert.equal((await pinned(twice, [none, none], { "pypi:foo": "1.0.0" })).text, null, "the same word for another package: by hand");
  assert.equal((await pinned(twice.replace('["foo"]', '["bar"]'), [none, none], { "pypi:foo": "1.0.0" })).text, twice.replace('["foo"]', '["bar"]').replace('"foo","foo"', '"foo==1.0.0","foo"'));
  const toml = '[mcp_servers."x-mcp"]\ncommand = "npx"\nargs = [\n  "-y", # yes\n  \'x-mcp\',\n]\nenv = { T = "x" }\n';
  assert.equal((await pinned(toml.replace(" # yes", ""), [none], { "npm:x-mcp": "1.4.0" })).text, toml.replace(" # yes", "").replace("'x-mcp'", "'x-mcp@1.4.0'"));
  assert.equal((await pinned("claude mcp add x-mcp npx x-mcp@latest", [none], { "npm:x-mcp": "1.4.0" })).text, "claude mcp add x-mcp npx x-mcp@1.4.0");
  const two = "claude mcp add x-mcp \\\n  -- npx -y x-mcp\nclaude mcp add y-mcp npx y-mcp";
  assert.equal((await pinned(two, [none, none], { "npm:x-mcp": "1.4.0", "npm:y-mcp": "2.0.0" })).text, two.replace("-y x-mcp", "-y x-mcp@1.4.0").replace("npx y-mcp", "npx y-mcp@2.0.0"));
});

test("a version already written is changed only for a known problem, mcp-remote counts, a range stays", async () => {
  const cfg = (args: string[]) => JSON.stringify({ mcpServers: { a: { command: "npx", args } } });
  const pins = { "npm:x": "2.0.0", "npm:mcp-remote": "0.19.0" };
  assert.deepEqual((await pinned(cfg(["x@1.0.0"]), [listed("1.0.0", [])], pins)).rows, []);
  assert.deepEqual((await pinned(cfg(["x@^1.0.0"]), [listed(null, null)], pins)).rows, []);
  const bad = await pinned(cfg(["x@1.0.0"]), [listed("1.0.0", ["MAL-1"])], pins);
  assert.deepEqual([bad.text, bad.rows[0].from.why, bad.rows[0].from.now], [cfg(["x@2.0.0"]), "malware", "1.0.0"]);
  assert.deepEqual(bad.rows[0].from.ids, ["MAL-1"]);
  const via = await pinned(cfg(["mcp-remote@0.1.15", "https://x.dev/mcp"]), [listed(null, null), listed("0.1.15", ["GHSA-1"])], pins);
  assert.deepEqual([via.text, via.rows[0].from.why], [cfg(["mcp-remote@0.19.0", "https://x.dev/mcp"]), "vuln"]);
  assert.deepEqual(via.rows[0].from.ids, ["GHSA-1"]);
  const checked = await checkServers(readPasted(cfg(["x"])), "web", async () => Response.json({ results: [listed(null, null)] }));
  const [row] = await pinRows(checked, async () => Response.json({ results: [{ state: "ok", pin: { version: "2.0.0", at: 1, newest: "2.0.0", newestAt: 1, why: "fix", ids: ["GHSA-1"] } }] }));
  assert.deepEqual(typeof row.pin === "object" && row.pin.ids, ["GHSA-1"], "the page gets what the site answered");
});

test("asks what a change brings with the version already checked, and shows it for that version only", async () => {
  const text = JSON.stringify({ mcpServers: { a: { command: "npx", args: ["x@1.0.0"] }, b: { command: "npx", args: ["x@1.1.0"] }, c: { command: "npx", args: ["y"] } } });
  const checked = await checkServers(readPasted(text), "web", async () => Response.json({ results: [listed("1.0.0", ["GHSA-1"]), listed("1.1.0", ["GHSA-1"]), listed(null, null)] }));
  let sent: unknown;
  const rows = await pinRows(checked, async (_, init) => {
    sent = JSON.parse(String(init?.body)).servers;
    return Response.json({ results: [{ hosts: ["a.dev"], runs: [] }, null, null].map((gains) => ({ state: "ok", pin: { version: "2.0.0", at: 1, newest: "2.0.0", newestAt: 1, why: "fix" }, gains })) });
  });
  assert.deepEqual(sent, [{ key: "npm:x", version: "1.0.0" }, { key: "npm:x", version: "1.1.0" }, { key: "npm:y" }]);
  assert.deepEqual(rows.map((r) => r.gains ?? null), [{ hosts: ["a.dev"], runs: [] }, null, null]);
});

test("no version for a server with a high signal, no whole file for Claude Code's own, and no answer is not an all-clear", async () => {
  const cfg = '{"mcpServers":{"a":{"command":"npx","args":["x"]}}}';
  const risky = await pinned(cfg, [listed(null, null, [{ ruleId: "code.exfil", severity: "high", message: "m", evidence: "e" }])], { "npm:x": "2.0.0" });
  assert.deepEqual([risky.rows[0].pin, risky.text], ["risk", null]);
  assert.equal((await pinned(cfg, [listed(null, null)], {})).rows[0].pin, "none");
  const own = await pinned('{"projects":{"/p":{"history":[],"mcpServers":{"a":{"command":"npx","args":["x"]}}}}}', [listed(null, null)], { "npm:x": "2.0.0" });
  assert.deepEqual([own.rows[0].to, own.text], ["x@2.0.0", null]);
  const [checked] = await checkServers(readPasted(cfg), "web", async () => Response.json({ results: [listed(null, null)] }));
  assert.equal((await pinRows([checked], async () => new Response("{}", { status: 429 })))[0].pin, "failed");
});

test("no answer from DuoM is shown as not checked, not as clean", async () => {
  const out = await checkServers(config, "web", async () => new Response("{}", { status: 429 }));
  assert.equal(out[0].state, "failed");
  assert.ok(out.every((r) => r.checked === "none"));
});

// One server and DuoM's answer to it (null: no answer). The page and `duom audit` have to say the same about each.
const item = { title: "G", version: "1.4.0", url: "https://duom.cloud/servers/a/g", signals: [] };
const nothing = { version: null, vulns: null, item: null };
const npx = (...args: string[]) => ({ command: "npx", args });
const CASES: [what: string, server: object, answer: object | null, checked: Checked["checked"], basis?: string][] = [
  ["listed, no version written", npx("g"), { ...nothing, item }, "full", "1.4.0"],
  ["listed, the written version asked about", npx("g@2.0.0"), { version: "2.0.0", vulns: [], item }, "full", "2.0.0"],
  ["listed, the written version is the one DuoM checked", npx("g@1.4.0"), { version: "1.4.0", vulns: null, item }, "full", "1.4.0"],
  ["listed, no answer about the written version", npx("g@2.0.0"), { version: "2.0.0", vulns: null, item }, "part"],
  ["listed, a range is written", npx("g@^1.0.0"), { ...nothing, item }, "part"],
  ["listed, at an address", { url: "https://a.dev/mcp" }, { ...nothing, item }, "full"],
  ["not listed, the written version asked about", npx("g@1.0.0"), { version: "1.0.0", vulns: [], item: null }, "part", "1.0.0"],
  ["not listed, its newest version asked about", npx("g"), { ...nothing, release: { version: "3.0.0", withdrawn: false, vulns: [] } }, "part", "3.0.0"],
  ["not listed, no answer about the written version", npx("g@1.0.0"), { version: "1.0.0", vulns: null, item: null }, "none"],
  ["not listed, no answer about its newest version", npx("g"), { ...nothing, release: { version: "3.0.0", withdrawn: false, vulns: null } }, "none"],
  ["not listed, at an address", { url: "https://a.dev/mcp" }, nothing, "none"],
  ["DuoM did not answer", npx("g"), null, "none"],
  ["an address with a personal key in it", { url: "https://a.dev/s/0123456789abcdef0123456789abcdef/mcp" }, null, "none"],
  ["a program on this computer", { command: "node", args: ["C:/tools/server.js"] }, null, "none"],
];
for (const [what, server, answer, checked, basis] of CASES)
  test(`how much was checked, the same here and in the CLI: ${what}`, async () => {
    const pasted = readPasted(JSON.stringify({ mcpServers: { a: server } }));
    const [r] = await checkServers(pasted, "web", async () => (answer ? Response.json({ results: [answer] }) : new Response("{}", { status: 503 })));
    assert.equal(r.checked, checked);
    assert.equal(r.basis?.version, basis, "a version is named only when the answer is about it");
    const { text } = report([{ ...pasted[0], tool: "T", file: "/h/c.json", where: "", scope: "user", id: identify(server) }], [answer], { home: "/h" });
    assert.match(text, { full: /-- a {2}no problems found/, part: /-- a {2}partly checked: /, none: /-- a {2}not checked: / }[checked]);
  });

test("a pinned version that has just come out is said, in the page as in the CLI", async () => {
  const [r] = await checkServers(readPasted("npx -y g@2.0.0"), "web", async () => Response.json({ results: [{ version: "2.0.0", vulns: [], recent: "2026-12-25T23:46:43.000Z", item }] }));
  assert.deepEqual(r.signals, [{ ruleId: "local.recent", severity: "info", message: "This version came out less than 7 days ago", evidence: "2.0.0, 2026-12-25" }]);
});

test("the warnings of the config itself stay when nothing could be looked up", async () => {
  const [a, b] = await checkServers(readPasted('{"mcpServers":{"a":{"command":"npx","args":["notes"],"env":{"NOTES_KEY":"abcd1234efgh5678"}},"b":{"command":"uvx","args":["--from","zotero-mcp-server==0.18.1","zotero-mcp"]}}}'), "web", async () => new Response("{}", { status: 503 }));
  assert.deepEqual([a.checked, a.signals[0].severity, a.signals[0].evidence], ["none", "medium", "NOTES_KEY"]);
  assert.match(b.signals[0].message, /reported as malware/, "a version written there that nobody could check may be the bad one");
});

test("says which version each package answer is about: the pinned one, or DuoM's newest when none is pinned", async () => {
  const two = readPasted('{"mcpServers":{"a":{"command":"npx","args":["-y","pkg-a"]},"b":{"command":"npx","args":["-y","pkg-b@2.0.0"]}}}');
  const out = await checkServers(two, "web", async () => Response.json({ results: [{ version: null, vulns: null, item: { title: "A", version: "1.4.0", url: "https://duom.cloud/servers/a", signals: [] } }, { version: "2.0.0", vulns: [], item: { title: "B", version: "2.1.0", url: "https://duom.cloud/ko/servers/io.github.b/b", signals: [] } }] }));
  assert.deepEqual(out.map((r) => r.basis), [{ version: "1.4.0", pinned: false }, { version: "2.0.0", pinned: true }]);
  assert.deepEqual(out.map((r) => r.watch), ["a@", "io.github.b/b@npm:pkg-b@2.0.0"]);
});

test("a problem only the package's maker has published keeps that on its way to the page", async () => {
  const [one] = await checkServers(readPasted("uvx git==1.0.0"), "web", async () => Response.json({ results: [{ version: "1.0.0", vulns: ["GHSA-a"], vulnLevel: "high", makerOnly: ["GHSA-a"], makerSince: { "GHSA-a": "2026-10-27" }, item: null }] }));
  const said = one.signals.find((s) => s.ruleId === "local.vuln");
  assert.deepEqual([said?.makerOnly, said?.makerSince], ["all", { at: "2026-10-27", many: false }]);
  const checked = await checkServers(readPasted("uvx git"), "web", async () => Response.json({ results: [{ version: null, vulns: null, item: null }] }));
  const [row] = await pinRows(checked, async () => Response.json({ results: [{ state: "ok", pin: { version: "2.0.0", at: 1, newest: "2.0.0", newestAt: 1, why: "fix", ids: ["GHSA-a"], makerOnly: ["GHSA-a"], makerSince: { "GHSA-a": "2026-10-27" }, waits: 14 } }] }));
  assert.deepEqual(typeof row.pin === "object" && [row.pin.makerOnly, row.pin.makerSince, row.pin.waits], [["GHSA-a"], { "GHSA-a": "2026-10-27" }, 14]);
});

test("a version that does not exist is not called checked, and one taken down as malware keeps that", async () => {
  const servers = readPasted('{"mcpServers":{"g":{"command":"npx","args":["-y","g-mcp@99.0.0"]}}}');
  const ask: typeof fetch = async () => Response.json({ results: [{ version: "99.0.0", vulns: [], gone: "version", item }] });
  const [r] = await checkServers(servers, "web", ask);
  assert.deepEqual([r.checked, r.missed, r.basis, r.pin?.spec], ["part", "g-mcp@99.0.0", undefined, "g-mcp@99.0.0"]);
  const [bad] = await checkServers(servers, "web", async () => Response.json({ results: [{ version: "99.0.0", vulns: ["MAL-2026-1"], vulnLevel: "high", gone: "version", item }] }));
  assert.deepEqual([bad.checked, bad.missed, bad.pin?.why, bad.signals[0].severity], ["full", undefined, "malware", "high"]);
});
