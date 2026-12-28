import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { check, collect, columns, configFiles, fromCommand, identify, localSignals, looks, parseTomlServers, report, serversIn, stripJsonc } from "./audit.mjs";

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

test("Antigravity: its file, an empty one, and its own add command", () => {
  const home = mkdtempSync(join(tmpdir(), "duom-ag-"));
  mkdirSync(join(home, ".gemini", "config"), { recursive: true });
  const file = join(home, ".gemini", "config", "mcp_config.json");
  writeFileSync(file, ""); // how Antigravity leaves it until a server is added
  assert.deepEqual(collect({ home, cwd: home, env: {} }), { found: [], problems: [] });
  writeFileSync(file, JSON.stringify({ mcpServers: { duom: { serverUrl: "https://duom.cloud/mcp" } } }));
  assert.deepEqual(collect({ home, cwd: home, env: {} }).found.map((f) => [f.tool, f.id.key]), [["Antigravity", "url:duom.cloud/mcp"]]);
  assert.deepEqual(fromCommand('agy mcp add --type http -H "Authorization: Bearer x" duom https://duom.cloud/mcp'), [{ name: "duom", server: { url: "https://duom.cloud/mcp", headers: { Authorization: "Bearer x" } } }]);
  assert.deepEqual(fromCommand("agy mcp add -e TOKEN=x github -- npx -y a@1.0.0").map((x) => [x.name, x.server.args]), [["github", ["-y", "a@1.0.0"]]]);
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

test("a pinned version that has just come out is a note, never a problem, for mcp-remote too", async () => {
  const { signalsFor, check } = await import("./audit.mjs");
  const recent = new Date(Date.now() - 30 * 3_600_000).toISOString();
  const day = recent.slice(0, 10);
  const none = { vulns: [], item: null };
  const server = { command: "npx", args: ["-y", "x-mcp@2.6.0"] };
  const f = { name: "x", server, id: identify(server), scope: "user", tool: "T", file: "/h/c.json", where: "" };
  const notes = (r, more) => signalsFor({ ...f, ...more }, r).filter((s) => s.ruleId === "local.recent").map((s) => [s.severity, s.evidence]);
  assert.deepEqual(notes({ version: "2.6.0", ...none, recent }), [["info", `2.6.0, ${day}`]]);
  assert.deepEqual(notes({ version: "2.6.0", ...none, recent: null }), []);
  assert.deepEqual(notes({ version: "2.6.0", ...none }), [], "an older DuoM says nothing about it");
  assert.deepEqual(notes(null, { viaAnswer: { version: "0.20.0", ...none, recent } }), [["info", `mcp-remote@0.20.0, ${day}`]]);
  const { text, high } = report([f], [{ version: "2.6.0", vulns: [], recent, item: { title: "X", version: "2.6.0", signals: [], url: "https://duom.cloud/servers/a/x" } }], { home: "/h" });
  assert.match(text, /-- x {2}no problems found, 2\.6\.0 has been out for 1 day\n/);
  assert.match(text, /1 with no problems found/);
  assert.match(text, /Out for less than 7 days: /);
  assert.equal(high, 0);
  const api = async (path, { servers }) => ({ results: servers.map((s) => ({ key: s.key, version: s.version, vulns: [], recent, item: null, release: null })) });
  assert.match((await check(api, ["npx", "-y", "x-mcp@2.6.0"])).text, /Note: 2\.6\.0 has been out for 1 day\. DuoM waits at least 7 days/);
});

test("localSignals: a folder too wide to open, named after the package or mounted into a container", () => {
  const rule = (command, ...args) => localSignals({ command, args }, identify({ command, args }), "user").filter((s) => s.ruleId.startsWith("local.open-")).map((s) => [s.ruleId.slice(11), s.evidence])[0] ?? null;
  const fs = (...args) => rule("npx", "-y", "@modelcontextprotocol/server-filesystem@2.6.0", ...args);
  for (const p of ["/", "C:\\", "c:/", "/mnt/c"]) assert.deepEqual(fs(p), ["computer", p], p);
  for (const p of ["~", "~/", "/Users/me", "/home/me/", "C:\\Users\\me", "C:/Users/me", "%USERPROFILE%", "$HOME", "${HOME}", "${env:HOME}", "${userHome}", "/root", "/Users", "/mnt/c/Users/me"]) assert.deepEqual(fs(p), ["home", p], p);
  for (const p of ["~/.ssh", "/Users/me/.aws/credentials", "C:\\Users\\me\\.kube", "~/.config/gcloud"]) assert.deepEqual(fs(p), ["keys", p], p);
  for (const p of ["/Users/me/Documents", "~/code", "C:\\Users\\me\\Desktop", "D:\\", ".", "/data", "~/.sshfs", "~/.config", "/home/me/.awsome", "--readonly"]) assert.equal(fs(p), null, p);
  assert.deepEqual(fs("/Users/me/code", "~/.ssh", "/", "/"), ["computer", "/"], "the worst one, once");
  assert.deepEqual([fs("--root=~"), fs("--root", "/"), fs("--path", "/"), fs("--base-path=/")], [["home", "~"], ["computer", "/"], null, null], "part of a web address is not a folder");
  assert.equal(rule("npx", "--prefix=~/", "-y", "x-mcp", "--root", "/code"), null, "npx's own option");
  assert.deepEqual(rule("cmd", "/c", "npx", "-y", "x-mcp", "C:\\"), ["computer", "C:\\"]);
  assert.deepEqual(rule("uvx", "--from", "mcp-files==1.0", "mcp-files", "~"), ["home", "~"]);
  assert.equal(rule("npx", "mcp-remote", "https://x.dev/mcp", "/"), null);
  const docker = (...args) => rule("docker", "run", "-i", "--rm", ...args);
  assert.deepEqual(docker("-v", "/:/host", "mcp/x"), ["computer", "/"]);
  assert.deepEqual(docker("-v", "${env:HOME}:/h:ro", "mcp/x", "/h"), ["home", "${env:HOME}"]);
  assert.deepEqual(docker("--volume=C:\\Users\\me:/h", "mcp/x"), ["home", "C:\\Users\\me"]);
  assert.deepEqual(docker("--mount", "type=bind,src=/Users/me,dst=/projects", "mcp/x"), ["home", "/Users/me"]);
  assert.equal(docker("-v", "/Users/me/code:/", "-v", "data:/root", "mcp/filesystem", "/"), null, "a folder inside the container");
  assert.deepEqual(docker("-v", "~/.aws:/root/.aws", "mcp/notes"), ["keys", "~/.aws"]);
  assert.equal(docker("-v", "~/.aws:/root/.aws", "mcp/aws-docs"), null, "what an AWS server is for");
});

test("report: a home folder that is open is something to look at, with what to change", () => {
  const server = { command: "npx", args: ["files-mcp@1.0.0", "/Users/me"] };
  const { text, high } = report([{ tool: "Cursor", file: "/h/.cursor/mcp.json", scope: "user", where: "", name: "files", server, id: identify(server) }], [{ version: "1.0.0", vulns: [], item: null }], { home: "/h" });
  assert.match(text, /Your whole home folder is open to it: It can reach every file/);
  assert.match(text, /Fix: Change \/Users\/me to only the folder it needs/);
  assert.match(text, /1 to look at/);
  assert.equal(high, 0);
});

test("config readers: JSONC, TOML with multi-line arrays, Claude Code projects", () => {
  assert.deepEqual(JSON.parse(stripJsonc('{\n // note\n "servers": {"a": {"url": "https://x//y"},}, /* c */\n}')), { servers: { a: { url: "https://x//y" } } });
  const toml = `model = "o3"\n[mcp_servers.git]\ncommand = "uvx"\nargs = [\n  "mcp-server-git==2.1.0",\n  '--repo', # comment\n]\n[mcp_servers.git.env]\nGIT_TOKEN = "abc12345678"\n[mcp_servers."my-web"]\nurl = 'https://w.dev/mcp'\n[profiles.x]\ncommand = "nope"\n`;
  assert.deepEqual(parseTomlServers(toml), { git: { command: "uvx", args: ["mcp-server-git==2.1.0", "--repo"], env: { GIT_TOKEN: "abc12345678" } }, "my-web": { url: "https://w.dev/mcp" } });
  const claude = JSON.stringify({ mcpServers: { a: { command: "npx", args: ["a"] } }, projects: { "D:/p": { mcpServers: { b: { url: "https://b" } } } } });
  assert.deepEqual(serversIn({ format: "claude", key: "mcpServers" }, claude).map((x) => [x.name, x.where]), [["a", ""], ["b", "D:/p"]]);
});

test("Claude Desktop from the Microsoft Store keeps its settings in a folder of its own", () => {
  const files = (platform, env) => configFiles({ home: "/h", cwd: "/w", platform, env }).filter((f) => f.tool === "Claude Desktop").map((f) => f.file.replaceAll("\\", "/"));
  assert.deepEqual(files("win32", { APPDATA: "/r", LOCALAPPDATA: "/l" }), ["/r/Claude/claude_desktop_config.json", "/l/Packages/Claude_pzs8sxrjxfjjc/LocalCache/Roaming/Claude/claude_desktop_config.json"]);
  assert.deepEqual(files("darwin", {}), ["/h/Library/Application Support/Claude/claude_desktop_config.json"]);
  assert.deepEqual(files("linux", {}), ["/h/.config/Claude/claude_desktop_config.json"]);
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

test("report: OSV answer for the version run replaces the catalog's version signals; offline is not 'not found'", () => {
  const f = (name, server, scope = "user") => ({ tool: "Cursor", file: "/h/.cursor/mcp.json", scope, where: "", name, server, id: identify(server) });
  const found = [f("zot", { command: "uvx", args: ["zotero-mcp==0.18.1"] }), f("pw", { command: "npx", args: ["@playwright/mcp@1.0.0"] }), f("odd", { command: "npx", args: ["nobody-knows@1.0.0"] }), f("gone", { command: "npx", args: ["x@1.0.0"] })];
  const known = { ruleId: "code.known-vuln", severity: "high", message: "This version has known security vulnerabilities", evidence: "zotero-mcp@0.18.0: OLD" };
  const results = [
    { key: "pypi:zotero-mcp", version: "0.18.1", vulns: ["MAL-1"], item: { title: "Zotero", version: "0.18.0", url: "u", signals: [known] } },
    { key: "npm:@playwright/mcp", version: "1.0.0", vulns: [], item: { title: "Playwright", version: "1.0.0", url: "u2", signals: [] } },
    { key: "npm:nobody-knows", version: "1.0.0", vulns: [], item: null },
    null,
  ];
  const { text, high } = report(found, results, { all: true });
  assert.equal(high, 1);
  assert.match(text, /\n4 MCP servers: 1 to fix, 1 with no problems found, 2 not fully checked\. Nothing was changed\.\n/);
  assert.match(text, /\|-- zot 1 problem\n\| {3}\* Malware: Version 0\.18\.1 was made to do harm\.\n\| {5}Fix: Remove "zot" now/);
  assert.ok(!text.includes("OLD"), "the catalog's signal is about another version");
  assert.match(text, /DuoM checked 0\.18\.0, you use 0\.18\.1/);
  assert.match(text, /-- pw {2}no problems found\n/);
  assert.match(text, /-- odd {2}partly checked: no known security problems in 1\.0\.0\n/);
  assert.match(text, /-- gone {2}not checked: DuoM did not answer\n/);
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

test("a listed server is not called clean when the version written there was not checked", () => {
  const f = (name, server) => ({ tool: "T", file: "/h/c.json", where: "", scope: "user", name, server, id: identify(server) });
  const item = { title: "G", url: "u", version: "1.4.0", signals: [] };
  const line = (server, answer, via) => report([{ ...f("a", server), ...(via && { viaAnswer: via }) }], [answer]).text.match(/-- a {2}(.*)/)[1];
  // OSV did not answer, or the version is a range nobody can ask about.
  assert.equal(line({ command: "npx", args: ["g@2.0.0"] }, { version: "2.0.0", vulns: null, item }), "partly checked: g@2.0.0 itself was not checked");
  assert.equal(line({ command: "npx", args: ["g@^1.0.0"] }, { version: null, vulns: null, item }), "partly checked: g@^1.0.0 itself was not checked");
  // The version DuoM lists was checked by DuoM itself.
  assert.equal(line({ command: "npx", args: ["g@1.4.0"] }, { version: "1.4.0", vulns: null, item }), "no problems found");
  assert.equal(line({ command: "npx", args: ["g@2.0.0"] }, { version: "2.0.0", vulns: [], item }), "no problems found");
  const via = { command: "npx", args: ["mcp-remote@0.1.37", "https://a.dev/mcp"] };
  const remote = { version: null, vulns: null, item };
  assert.equal(line(via, remote, { version: "0.1.37", vulns: null }), "partly checked: mcp-remote@0.1.37 itself was not checked");
  assert.equal(line(via, remote, { version: "0.1.37", vulns: [] }), "no problems found");
});

test("a server nobody looked up never reads as a good result", () => {
  const f = (name, server) => ({ tool: "T", file: "/h/c.json", where: "", scope: "user", name, server, id: identify(server) });
  const mine = f("mine", { command: "node", args: ["a.js"] });
  const good = f("good", { command: "npx", args: ["g@1.0.0"] });
  const answer = { version: "1.0.0", vulns: [], item: { title: "G", url: "u", version: "1.0.0", signals: [] } };
  assert.match(report([mine], [null]).text, /\n1 MCP server: 1 not fully checked\. /);
  const both = report([mine, good], [null, answer]).text;
  assert.match(both, /\n2 MCP servers: 1 with no problems found, 1 not fully checked\. /);
  assert.match(both, /not a promise that it is safe/);
  const off = report([good], [null], { offline: "fetch failed" }).text;
  assert.match(off, /could not be reached \(fetch failed\), so this check is not complete/);
  assert.ok(!off.toLowerCase().includes("no problems"));
});

test("report: the exact edit for each problem, told once for the same server in two files, and the count last", () => {
  const entry = (tool, name, server) => ({ tool, file: `/h/.${tool}/mcp.json`, scope: "user", where: "", name, server, id: identify(server) });
  const vuln = { command: "uvx", args: ["Zotero_MCP==0.18.1"] };
  const old = { command: "npx", args: ["-y", "ordewell@0.17.1"] };
  const listed = (version, signals = []) => ({ title: "T", url: "https://duom.cloud/x", version, signals });
  const pin = (version) => ({ version, at: Date.now() - 9.5 * 86_400_000 });
  const ask = (to, vulns = ["GHSA-1"], vulnLevel = "high") => report([{ ...entry("cursor", "zot", vuln), pin: to }], [{ version: "0.18.1", vulns, vulnLevel, item: listed("0.18.2") }], { home: "/h" }).text;

  const { text } = report(
    [{ ...entry("cursor", "ord", old), pin: pin("0.17.11") }, ...["cursor", "codex"].map((tool) => ({ ...entry(tool, "zot", vuln), pin: pin("0.18.2") }))],
    [{ version: "0.17.1", vulns: [], item: listed("0.17.12") }, ...[0, 1].map(() => ({ version: "0.18.1", vulns: ["GHSA-1"], vulnLevel: "high", item: listed("0.18.2") }))],
    { home: "/h" },
  );
  assert.match(text, /\* Checking ~\/\.cursor\/mcp\.json found 2 MCP servers in cursor\n\|\n\|-- ord 1 update\n/);
  assert.match(text, /Update available: You use 0\.17\.1, DuoM recommends 0\.17\.11 \(out for 9 days\)\.\n[| ]+Fix: Change ordewell@0\.17\.1 to ordewell@0\.17\.11\n/);
  assert.match(text, /\n`-- zot 1 problem\n {4}\* Known security problem: .*\n {6}Fix: Change Zotero_MCP==0\.18\.1 to Zotero_MCP==0\.18\.2\n/);
  assert.match(text, /\n`-- zot 1 problem, the same as in ~\/\.cursor\/mcp\.json\n/);
  assert.equal(text.split("Zotero_MCP==0.18.2").length, 2);
  assert.match(text, /\n3 MCP servers: 2 to fix, 1 to update\. /);
  assert.ok(!text.includes("no problems found"));

  assert.match(ask(pin("0.18.0")), /to Zotero_MCP==0\.18\.0/, "back to an older one when that is the clean one");
  assert.match(ask(null), /Fix: No version to recommend was found\. Stop using it until a replacement is verified\.\n/);
  assert.match(ask(undefined), /could not verify a replacement/i);
  assert.doesNotMatch(ask(undefined), /to the newest version|Newest:/);
  const calm = (to) => report([{ ...entry("cursor", "ord", old), pin: to }], [{ version: "0.17.1", vulns: [], item: listed("0.17.12") }], { home: "/h" }).text;
  for (const to of [pin("0.17.0"), pin("0.17.1"), null, undefined]) assert.doesNotMatch(calm(to), /update/i, "without a problem, never to an older version or one nobody recommends");
  assert.match(ask(undefined, ["GHSA-1"], "low"), /1 to look at/, "a known problem always counts");
  assert.match(ask(undefined, ["GHSA-1", "MAL-1"]), /Remove "zot" now[^]*vulnerability\/MAL-1/);
});

test("report: every problem DuoM sent is told in plain words, a rule it does not know in DuoM's own; low ones are not problems", () => {
  const server = { command: "npx", args: ["g@1.0.0"] };
  const f = { tool: "T", file: "/h/c.json", where: "", scope: "user", name: "g", server, id: identify(server) };
  const s = (ruleId, severity) => ({ ruleId, severity, message: `Message of ${ruleId}`, evidence: "e" });
  const ask = (...signals) => report([f], [{ version: "1.0.0", vulns: [], item: { title: "G", url: "https://duom.cloud/g", version: "1.0.0", signals } }], { home: "/h" }).text;
  assert.match(ask(s("code.obfuscated", "medium"), s("new.rule", "high")), /g 2 problems\n {4}\* Message of new\.rule\n[^]*\* Scrambled code: [^]*Read more: https:\/\/duom\.cloud\/g\n/);
  assert.match(ask(s("code.install-script", "low")), /g {2}no big problems, runs a script while installing\n/);
});

test("report: loose versions and keys in a home file are tips, never something to fix; color only adds color", () => {
  const f = (name, server) => ({ tool: "T", file: "/h/c.json", where: "", scope: "user", name, server, id: identify(server) });
  const found = [f("a", { command: "uvx", args: ["pkg-a"] }), f("b", { command: "npx", args: ["pkg-b"] }), f("c\x1b[2J", { url: "https://x.dev/mcp", headers: { Authorization: "Bearer realvalue123" } })];
  const results = [{ item: null }, { item: null }, { item: null }];
  const { text } = report(found, results, { home: "/h" });
  assert.ok(!text.includes("problem"));
  assert.match(text, /-- b {2}not checked: not in DuoM's list, no version set\n/);
  assert.match(text, /list, key in plain text \(Authorization\)\n/);
  assert.match(text, /like pkg-a==1\.2\.3\n/);
  assert.ok(!text.includes("realvalue"));
  assert.ok(!text.includes("\x1b"), "a name can't redraw the terminal");
  const colored = report(found, results, { home: "/h", color: true }).text;
  assert.notEqual(colored, text);
  assert.equal(colored.replace(/\x1b\[[\d;]*m/g, ""), text);
});

test("report: every line fits the terminal except one with something to copy whole", () => {
  const server = { command: "npx", args: ["-y", "mcp-remote@0.1.15", "https://mcp.example.com/mcp"] };
  const found = [{ tool: "Cursor", file: "/h/.cursor/mcp.json", where: "", scope: "user", name: "리니어", server, id: identify(server), viaAnswer: { version: "0.1.15", vulns: ["GHSA-6xpm-ggf7-wc3p"] } }];
  for (const width of [50, 80, 200])
    for (const l of report(found, [{ item: null }], { home: "/h", tty: true, all: true, width }).text.split("\n")) assert.ok(columns(l) < Math.min(width, 100) || l.includes("https:"), `${width}: ${l}`);
});

test("looks: colors and lines for a terminal, plain ASCII for piped output", () => {
  assert.deepEqual(looks({}, {}), { tty: false, color: false, width: undefined });
  assert.deepEqual(looks({ isTTY: true, columns: 100 }, {}), { tty: true, color: true, width: 100 });
  assert.equal(looks({ isTTY: true }, { NO_COLOR: "1" }).color, false);
  assert.equal(join("/other", ".claude.json"), configFiles({ home: "/h", cwd: "/p", env: { CLAUDE_CONFIG_DIR: "/other" } })[0].file);
});

test("no unverified upgrade advice for packages or their remote connector", async () => {
  for (const command of ["npx demo@1.0.0", "uvx demo==1.0.0", "npx mcp-remote@1.0.0 https://example.org/mcp"]) {
    for (const state of ["none", "failed", "offline", "same", "malformed", "tag", "short", "ok"]) {
      const ask = async (path, { servers }) => {
        if (path === "/api/v1/pins") {
          if (state === "offline") throw new Error("offline");
          if (state === "malformed") return { results: [{ state: "ok", pin: {} }] };
          if (state === "tag") return { results: [{ state: "ok", pin: { version: "latest" } }] };
          if (state === "short") return { results: [] };
          return { results: [state === "same" ? { state: "ok", pin: { version: "1.0.0" } } : { state, pin: { version: "1.0.1" } }] };
        }
        return { results: servers.map(({ key, version }) => ({ key, item: null, version: version ?? null, vulns: version ? ["GHSA-example"] : null })) };
      };
      const { text, high } = await check(ask, [command]);
      assert.equal(high, 1);
      assert.match(text, /GHSA-example/);
      assert.doesNotMatch(text, /to the newest version|Newest:|@undefined/);
      if (state === "ok") assert.match(text, /Change .*1\.0\.0 to .*1\.0\.1/);
      else assert.match(text, state === "none" ? /Stop using it/ : /could not verify a replacement/i);
    }
  }
});

test("a problem only the package's maker has published says so: in the signal, in the report and in check", async () => {
  const { signalsFor } = await import("./audit.mjs");
  const server = { command: "uvx", args: ["git==1.0.0"] };
  const f = { tool: "T", file: "/h/c.json", where: "", scope: "user", name: "git", server, id: identify(server), pin: { version: "1.1.0", at: 0 } };
  const answer = (vulns, makerOnly) => ({ version: "1.0.0", vulns, vulnLevel: "high", item: null, ...(makerOnly && { makerOnly }) });
  const of = (...a) => signalsFor(f, answer(...a)).find((s) => s.ruleId === "local.vuln").makerOnly;
  assert.deepEqual([of(["GHSA-a"], ["GHSA-a"]), of(["GHSA-a", "GHSA-b"], ["GHSA-b"]), of(["GHSA-a"], []), of(["GHSA-a"]), of(["GHSA-a"], "oops")], ["all", 1, undefined, undefined, undefined]);
  const six = ["a", "b", "c", "d", "e", "f"].map((x) => "GHSA-" + x);
  assert.equal(of(six, six.slice(0, 5)), 5, "one that is not shown may be on OSV");
  const text = (...a) => report([f], [answer(...a)], { home: "/h" }).text;
  assert.match(text(["GHSA-a"], ["GHSA-a"]), /Read more: \S+GHSA-a\n +Source: The maker's own advisory, not on OSV \(the public list\) yet\n/);
  assert.match(text(["GHSA-a", "GHSA-b"], ["GHSA-b"]), /Source: 1 of its advisories is not on OSV \(the public list\) yet, only on its maker's page\n/);
  assert.doesNotMatch(text(["GHSA-a"], []), /OSV/);
  const day = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
  const dated = (vulns, makerSince) => report([f], [{ ...answer(vulns, vulns), makerSince }], { home: "/h" }).text;
  assert.match(dated(["GHSA-a"], { "GHSA-a": day(62) }), /not on OSV \(the public list\) yet, published 62 days ago\n/);
  assert.match(dated(["GHSA-a"], { "GHSA-a": day(1) }), /yet, published 1 day ago\n/);
  assert.match(dated(["GHSA-a", "GHSA-b"], { "GHSA-a": day(3), "GHSA-b": day(62) }), /yet, the oldest published 62 days ago\n/);
  for (const none of [{ "GHSA-a": day(0) }, { "GHSA-a": "oops" }, {}, "oops"]) assert.match(dated(["GHSA-a"], none), /\(the public list\) yet\n/);
  const api = async (path, { servers }) => ({ results: servers.map(({ key }) => (path.endsWith("pins") ? { state: "ok", pin: { version: "1.1.0", at: Date.now(), newest: "1.1.0", newestAt: Date.now(), why: "fix", ids: ["GHSA-a"], makerOnly: ["GHSA-a"] } } : { key, version: null, vulns: null, item: { title: "Git", version: "1.0.0", url: "https://duom.cloud/servers/a/git", signals: [] } })) });
  assert.match((await check(api, ["uvx", "git"])).text, /it fixes a known problem: GHSA-a \(its maker's own advisory, not on OSV yet\)/);
  const more = (pin) => async (...a) => { const got = await api(...a); return { results: got.results.map((r) => (r.pin ? { ...r, pin: { ...r.pin, ...pin } } : r)) }; };
  assert.match((await check(more({ makerSince: { "GHSA-a": day(62) } }), ["uvx", "git"])).text, /GHSA-a \(its maker's own advisory, not on OSV yet, published 62 days ago\)/);
  const waits = more({ why: "wait", newest: "1.2.0", newestAt: Date.now() - 9 * 86_400_000, waits: 14 });
  assert.match((await check(waits, ["uvx", "git"])).text, /too recent \(out for 9 days\)\. It can start programs or delete files, so DuoM waits 14 days\./);
  assert.doesNotMatch((await check(api, ["uvx", "git"])).text, /waits 14/);
});
