import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { collect, identify, localSignals, parseTomlServers, report, serversIn, stripJsonc } from "./audit.mjs";

test("identify: npx, uvx, docker, remote, mcp-remote, Windows cmd /c, local scripts", () => {
  assert.deepEqual(identify({ command: "npx", args: ["-y", "@playwright/mcp@0.0.40"] }), { key: "npm:@playwright/mcp", version: "0.0.40", runs: "npx -y @playwright/mcp@0.0.40" });
  assert.equal(identify({ command: "npx", args: ["-y", "@upstash/context7-mcp@latest"] }).version, undefined, "latest is not a pin");
  assert.equal(identify({ command: "cmd", args: ["/c", "npx", "-y", "Foo-Bar"] }).key, "npm:foo-bar");
  assert.equal(identify({ command: "C:\\nodejs\\npx.cmd", args: ["-p", "pkg@1.0.0", "run-it"] }).version, "1.0.0");
  assert.deepEqual([identify({ command: "uvx", args: ["Zotero_MCP==0.18.1"] })].map((x) => [x.key, x.version]), [["pypi:zotero-mcp", "0.18.1"]]);
  assert.equal(identify({ command: "uvx", args: ["--from", "mcp-server-git@2.1.0", "mcp-server-git"] }).version, "2.1.0");
  assert.equal(identify({ command: "uv", args: ["tool", "run", "--python", "3.12", "scrapling[ai]", "mcp"] }).key, "pypi:scrapling");
  assert.equal(identify({ command: "docker", args: ["run", "-i", "--rm", "-e", "TOKEN", "ghcr.io/D4Vinci/scrapling:0.3", "mcp"] }).key, "oci:ghcr.io/d4vinci/scrapling");
  assert.equal(identify({ command: "docker", args: ["run", "--rm", "docker.io/library/postgres@sha256:abc"] }).key, "oci:postgres");
  assert.equal(identify({ type: "http", url: "https://Mcp.Example.com/mcp/?key=SECRET" }).key, "url:mcp.example.com/mcp");
  assert.equal(identify({ type: "http", url: "https://mcp.example.com/mcp?key=SECRET" }).runs, "https://mcp.example.com/mcp", "no query shown or sent");
  assert.equal(identify({ command: "npx", args: ["mcp-remote", "https://x.dev/sse"] }).key, "url:x.dev/sse");
  assert.equal(identify({ command: "node", args: ["C:/me/server.js"] }).local, true);
  assert.equal(identify({ command: "uvx", args: ["git+https://github.com/a/b"] }).local, true);
});

test("localSignals: plain-text keys by name only, never the value; placeholders and ${VAR} are fine", () => {
  const s = { command: "npx", args: ["x@1.0.0"], env: { GITHUB_TOKEN: "ghp_realvalue12345", OTHER_KEY: "${OTHER_KEY}", API_KEY: "<your key>", DEBUG: "true-ish-long" } };
  const out = localSignals(s, identify(s), "project");
  assert.equal(out.length, 1);
  assert.equal(out[0].severity, "medium");
  assert.equal(out[0].evidence, "GITHUB_TOKEN");
  assert.ok(!JSON.stringify(out).includes("ghp_realvalue"));
  assert.equal(localSignals(s, identify(s), "user")[0].severity, "info");
  const u = { command: "npx", args: ["y"] };
  assert.match(localSignals(u, identify(u), "user")[0].message, /No version pinned/);
});

test("config readers: JSONC, TOML with multi-line arrays, Claude Code projects", () => {
  assert.deepEqual(JSON.parse(stripJsonc('{\n // note\n "servers": {"a": {"url": "https://x//y"},}, /* c */\n}')), { servers: { a: { url: "https://x//y" } } });
  const toml = `model = "o3"\n[mcp_servers.git]\ncommand = "uvx"\nargs = [\n  "mcp-server-git==2.1.0",\n  '--repo', # comment\n]\n[mcp_servers.git.env]\nGIT_TOKEN = "abc12345678"\n[mcp_servers."my-web"]\nurl = 'https://w.dev/mcp'\n[profiles.x]\ncommand = "nope"\n`;
  assert.deepEqual(parseTomlServers(toml), { git: { command: "uvx", args: ["mcp-server-git==2.1.0", "--repo"], env: { GIT_TOKEN: "abc12345678" } }, "my-web": { url: "https://w.dev/mcp" } });
  const claude = JSON.stringify({ mcpServers: { a: { command: "npx", args: ["a"] } }, projects: { "D:/p": { mcpServers: { b: { url: "https://b" } } } } });
  assert.deepEqual(serversIn({ format: "claude", key: "mcpServers" }, claude).map((x) => [x.name, x.where]), [["a", ""], ["b", "D:/p"]]);
});

test("collect: reads the files that exist, reports unreadable ones, reads a file once", () => {
  const home = mkdtempSync(join(tmpdir(), "duom-audit-"));
  mkdirSync(join(home, ".cursor"));
  writeFileSync(join(home, ".cursor", "mcp.json"), JSON.stringify({ mcpServers: { pw: { command: "npx", args: ["@playwright/mcp"] } } }));
  mkdirSync(join(home, ".gemini"));
  writeFileSync(join(home, ".gemini", "settings.json"), "{ broken");
  const { found, problems } = collect({ home, cwd: home, platform: "linux", env: {} });
  assert.deepEqual(found.map((f) => [f.tool, f.name, f.id.key]), [["Cursor", "pw", "npm:@playwright/mcp"]]);
  assert.equal(problems.length, 1);
});

test("report: OSV answer for the version run replaces the catalog's version signals; offline is not 'not found'", async () => {
  const { report } = await import("./audit.mjs");
  const f = (name, server, scope = "user") => ({ tool: "Cursor", file: "/h/.cursor/mcp.json", scope, where: "", name, server, id: identify(server) });
  const found = [f("zot", { command: "uvx", args: ["zotero-mcp==0.18.1"] }), f("pw", { command: "npx", args: ["@playwright/mcp@1.0.0"] }), f("odd", { command: "npx", args: ["nobody-knows@1.0.0"] }), f("gone", { command: "npx", args: ["x@1.0.0"] })];
  const known = { ruleId: "code.known-vuln", severity: "high", message: "This version has known security vulnerabilities", evidence: "zotero-mcp@0.18.0: OLD" };
  const results = [
    { key: "pypi:zotero-mcp", version: "0.18.1", vulns: ["MAL-1"], item: { title: "Zotero", version: "0.18.0", url: "u", signals: [known] } },
    { key: "npm:@playwright/mcp", version: "1.0.0", vulns: [], item: { title: "Playwright", version: "1.0.0", url: "u2", signals: [] } },
    { key: "npm:nobody-knows", version: "1.0.0", vulns: [], item: null },
    null,
  ];
  const { text, high } = report(found, results);
  assert.equal(high, 1);
  assert.match(text, /\[high\] The version you run has known security vulnerabilities \(0\.18\.1: MAL-1\)/);
  assert.ok(!text.includes("OLD"), "the catalog's signal is about another version");
  assert.match(text, /DuoM checked 0\.18\.0, you run 0\.18\.1/);
  assert.equal((text.match(/Not found in DuoM's catalog/g) ?? []).length, 1, "only the server DuoM said it does not know");
  assert.match(text, /Summary: 1 with high risk signals, 0 with other signals, 1 not in DuoM.s catalog, 1 with nothing found, 1 that could not be looked up/);
});

test("printed command lines hide key values", async () => {
  const { shown } = await import("./audit.mjs");
  assert.equal(shown(["npx", "srv", "--api-key", "sk-123", "--token=abc", "--port", "80", "https://x.dev/m?key=1"]), "npx srv --api-key *** --token=*** --port 80 https://x.dev/m?***");
});

test("a version pinned here hides the registry's 'not pinned' signal", async () => {
  const { signalsFor } = await import("./audit.mjs");
  const unpinned = { ruleId: "mcp.unpinned", severity: "medium", message: "Version is not pinned", evidence: "x" };
  const f = (args) => ({ scope: "user", server: { command: "docker", args }, id: identify({ command: "docker", args }) });
  assert.equal(identify({ command: "docker", args: ["run", "img:0.3"] }).version, "0.3");
  assert.equal(signalsFor(f(["run", "img:0.3"]), { item: { signals: [unpinned] }, vulns: null }).length, 0);
  assert.equal(signalsFor(f(["run", "img"]), { item: { signals: [unpinned] }, vulns: null }).length, 1);
});

test("addresses with a token in the path are neither sent nor shown", async () => {
  const z = identify({ url: "https://actions.zapier.com/mcp/sk-ak-4f9a2b7c1d3e5f60718293a4b5c6d7e8/sse" });
  assert.equal(z.key, undefined);
  assert.equal(z.privateUrl, true);
  assert.equal(z.runs, "https://actions.zapier.com/mcp/***/sse");
  const p = identify({ url: "https://me:hunter2@mcp.example.com/mcp" });
  assert.deepEqual([p.key, p.privateUrl, p.runs], [undefined, true, "https://***@mcp.example.com/mcp"]);
  const a = identify({ command: "npx", args: ["mcp-remote", "https://api.arcade.dev/mcp/gw_3nhj1smjds7wvrnwlqwsezknil"] });
  assert.equal(a.key, undefined);
  assert.ok(!a.runs.includes("gw_3nhj"));
  assert.equal(identify({ url: "https://mcp.notion.com/mcp" }).key, "url:mcp.notion.com/mcp");
  assert.equal(identify({ url: "https://price2spy.usefulapi.io/mcp" }).key, "url:price2spy.usefulapi.io/mcp");
  assert.equal(identify({ url: "https://agent-observatory-sensor.nolimit-observatory.workers.dev/s/docs-slug-ok/mcp" }).key?.startsWith("url:"), true, "ordinary words with hyphens stay");
});

test("mcp-remote: the address is looked up, and its own version is checked too", async () => {
  const { signalsFor } = await import("./audit.mjs");
  const server = { command: "npx", args: ["-y", "mcp-remote@0.1.15", "https://mcp.notion.com/mcp"] };
  const id = identify(server);
  assert.equal(id.key, "url:mcp.notion.com/mcp");
  assert.deepEqual(id.via, { key: "npm:mcp-remote", version: "0.1.15" });
  const sig = signalsFor({ server, id, scope: "user", viaAnswer: { version: "0.1.15", vulns: ["GHSA-6xpm-ggf7-wc3p"] } }, { item: { signals: [] }, vulns: null });
  assert.match(sig[0].message, /mcp-remote, which connects to this server/);
});

test("the summary never counts a server nobody looked up as one with nothing found", () => {
  const found = [{ command: "node", args: ["a.js"] }, { command: "npx", args: ["pkg@1.0.0"] }].map((server, i) => ({ tool: "T", file: "f", where: "", scope: "user", name: `s${i}`, server, id: identify(server) }));
  const { text } = report(found, [null, { version: "1.0.0", vulns: [], item: { title: "P", url: "u", version: "1.0.0", signals: [] } }]);
  assert.match(text, /1 with nothing found, 1 that could not be looked up\./);
});

test("report: what to fix comes before the list, with the exact edit, once for the same server in two tools", () => {
  const entry = (tool, name, server) => ({ tool, file: `/h/.${tool}/mcp.json`, scope: "user", where: "", name, server, id: identify(server) });
  const vuln = { command: "uvx", args: ["Zotero_MCP==0.18.1"] };
  const old = { command: "npx", args: ["-y", "ordewell@0.17.1"] };
  const listed = (version, signals = []) => ({ title: "T", url: "https://duom.cloud/x", version, signals });
  const known = { ruleId: "code.known-vuln", severity: "high", message: "m", evidence: "zotero-mcp@0.18.2: GHSA-2" };
  const clean = { ruleId: "code.newer-release", severity: "info", message: "m", evidence: "zotero-mcp@0.19.0" };
  const ask = (item) => report([entry("cursor", "zot", vuln)], [{ version: "0.18.1", vulns: ["GHSA-1"], vulnLevel: "high", item }], [], "/h").text;

  const { text } = report(
    [entry("cursor", "ord", old), entry("cursor", "zot", vuln), entry("codex", "zot", vuln)],
    [{ version: "0.17.1", vulns: [], item: listed("0.17.11") }, ...[0, 1].map(() => ({ version: "0.18.1", vulns: ["GHSA-1"], vulnLevel: "high", item: listed("0.18.2") }))],
    [],
    "/h",
  );
  assert.ok(text.indexOf("DO THIS") < text.indexOf("ALL SERVERS"));
  assert.match(text, /1\. \[high\] zot: .*\n {3}Fix: change Zotero_MCP==0\.18\.1 to Zotero_MCP==0\.18\.2\n/);
  assert.match(text, /In: {2}cursor {2}~\/\.cursor\/mcp\.json\n {3}In: {2}codex/);
  assert.match(text, /2\. \[update\] ord: .*\n {3}Fix: change ordewell@0\.17\.1 to ordewell@0\.17\.11\n/);
  assert.ok(!text.includes("3. ["));

  assert.match(ask(listed("0.18.2", [known, clean])), /to Zotero_MCP==0\.19\.0/, "never to a version that is vulnerable too");
  assert.doesNotMatch(ask(listed("0.18.2", [known])), /Fix: change/);
  assert.doesNotMatch(ask(listed("0.9.0")), /Fix: change/, "never to an older version");
  assert.match(ask(null), /Fix: see the newest version on https:\/\/pypi\.org\/project\/zotero-mcp\//);
  assert.match(report([entry("cursor", "zot", vuln)], [{ version: "0.18.1", vulns: ["MAL-1"], item: null }]).text, /Fix: remove "zot"/);
});

test("report: nothing to do says so without calling it safe", () => {
  const server = { command: "node", args: ["a.js"] };
  assert.match(report([{ tool: "T", file: "f", where: "", scope: "user", name: "a", server, id: identify(server) }], [null]).text, /Nothing to fix from what could be checked \(not a safety guarantee\)/);
});

test("report: loose versions and keys in a home file are one tip each, never something to fix; paint only adds color", async () => {
  const { paint, configFiles } = await import("./audit.mjs");
  const f = (name, server) => ({ tool: "T", file: "/h/c.json", where: "", scope: "user", name, server, id: identify(server) });
  const found = [f("a", { command: "uvx", args: ["pkg-a"] }), f("b", { command: "npx", args: ["pkg-b"] }), f("c", { url: "https://x.dev/mcp", headers: { Authorization: "Bearer realvalue123" } })];
  const { text } = report(found, [{ item: null }, { item: null }, { item: null }], [], "/h");
  assert.match(text, /Nothing to fix/);
  assert.match(text, /ALSO GOOD TO DO\nNo version pinned: a, b\n.*pkg-a==1\.2\.3/);
  assert.match(text, /Key in plain text: c \(Authorization\) in ~\/c\.json/);
  assert.ok(!text.includes("realvalue"));
  assert.notEqual(paint(text), text);
  assert.equal(paint(text).replace(/\x1b\[[\d;]*m/g, ""), text);
  assert.equal(configFiles({ home: "/h", cwd: "/p", env: { CLAUDE_CONFIG_DIR: "/other" } })[0].file, join("/other", ".claude.json"));
});

test("report, short form: one line per outcome, a server is in one place only, and 'not in DuoM' never reads as checked", () => {
  const f = (name, server) => ({ tool: "T", file: "/h/c.json", where: "", scope: "user", name, server, id: identify(server) });
  const item = (signals = []) => ({ title: "T", url: "u", version: "1.0.0", signals });
  const found = [f("good", { command: "npx", args: ["g@1.0.0"] }), f("minor", { command: "npx", args: ["m@1.0.0"] }), f("unlisted", { command: "uvx", args: ["u==2.6.7"] }), f("mine", { command: "node", args: ["a.js"] }), f("mine", { command: "node", args: ["a.js"] }), f("bad", { command: "npx", args: ["b@1.0.0"] })];
  const results = [{ vulns: [], item: item() }, { vulns: [], item: item([{ ruleId: "x", severity: "low", message: "m", evidence: "e" }]) }, { version: "2.6.7", vulns: [], item: null }, null, null, { version: "1.0.0", vulns: ["GHSA-1"], vulnLevel: "high", item: null }];
  const { text } = report(found, results, [], "/h", false);
  assert.match(text, /OTHER SERVERS\nnothing found +good\nminor signals +minor\nnot in DuoM +unlisted \(no known vulnerabilities in 2\.6\.7\)\nnot checked +mine\n/);
  assert.equal((text.match(/\bbad\b/g) ?? []).length, 1);
  assert.ok(!text.includes("ALL SERVERS") && !text.includes("Summary:"));
  const full = report(found, results, [], "/h").text;
  assert.match(full, /No known vulnerabilities in 2\.6\.7\. Nothing else was checked\./);
});
