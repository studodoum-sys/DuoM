import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { audit, check, report } from "./audit.mjs";
import { addHook, removeHook, undoLast } from "./files.mjs";
import { fromCommand, identify, lookup, pinned, signalsFor } from "./mcp-config.mjs";
import { isOn, turnOff, turnOn } from "./watch.mjs";
import { run } from "./watch-hook.mjs";

const one = (text) => {
  const [s, ...more] = fromCommand(text);
  assert.equal(more.length, 0, text);
  return s && { name: s.name, ...identify(s.server) };
};

test("fromCommand: the install commands people copy, as the servers they add", () => {
  for (const [text, name, key, version] of [
    ["claude mcp add playwright npx @playwright/mcp@latest", "playwright", "npm:@playwright/mcp", undefined],
    ["$ claude mcp add --transport http --scope user notion https://mcp.notion.com/mcp", "notion", "url:mcp.notion.com/mcp", undefined],
    ["claude mcp add --env API_KEY=abc OTHER=1 --transport stdio fs -- npx -y some-pkg@1.2.3 --dir /tmp", "fs", "npm:some-pkg", "1.2.3"],
    ["claude mcp add-json gh '{\"command\":\"docker\",\"args\":[\"run\",\"-i\",\"ghcr.io/github/github-mcp-server\"]}'", "gh", "oci:ghcr.io/github/github-mcp-server", undefined],
    ["codex mcp add ctx --env A=b -- npx -y @upstash/context7-mcp", "ctx", "npm:@upstash/context7-mcp", undefined],
    ["codex mcp add figma --url https://mcp.figma.com/mcp", "figma", "url:mcp.figma.com/mcp", undefined],
    ["gemini mcp add -s user git uvx mcp-server-git==2025.9.25", "git", "pypi:mcp-server-git", "2025.9.25"],
    ["code --add-mcp '{\"name\":\"pw\",\"command\":\"npx\",\"args\":[\"@playwright/mcp@0.0.1\"]}'", "pw", "npm:@playwright/mcp", "0.0.1"],
    ["npx -y @playwright/mcp@latest", "@playwright/mcp", "npm:@playwright/mcp", undefined],
    ["claude mcp add fs \\\n  -- npx -y some-pkg", "fs", "npm:some-pkg", undefined],
    ["https://mcp.linear.app/sse", "mcp.linear.app", "url:mcp.linear.app/sse", undefined],
    ["https://www.npmjs.com/package/@playwright/mcp", "@playwright/mcp", "npm:@playwright/mcp", undefined],
  ]) {
    const s = one(text);
    assert.deepEqual([s?.name, s?.key, s?.version], [name, key, version], text);
  }
  assert.equal(fromCommand("npx a-mcp\n# a comment\nuvx b-mcp && uvx c-mcp").length, 3);
  for (const text of ["", "hello there", "npm install", "claude mcp list", "https://github.com/a/b", "claude mcp add-json x {bad"]) assert.deepEqual(fromCommand(text), [], text);
});

test("fromCommand: a key in the command is kept for the local check, and never shown", () => {
  const [s] = fromCommand("claude mcp add gh --header 'Authorization: Bearer abcdef123456' -t http https://api.example.com/mcp -e TOKEN=abcdefghijk");
  assert.deepEqual(s.server, { url: "https://api.example.com/mcp", env: { TOKEN: "abcdefghijk" }, headers: { Authorization: "Bearer abcdef123456" } });
});

test("identify: a path or a git address given to npx is not a package name, so it is never sent", () => {
  for (const spec of ["C:\\Users\\me\\x.js", "./server", "/home/me/server", "../x", "~/x", "github:me/private", "me/private", "https://github.com/me/x", "file:./x"]) assert.equal(identify({ command: "npx", args: ["-y", spec] }).key, undefined, spec);
  assert.equal(identify({ command: "uvx", args: ["pkg@latest"] }).version, undefined);
});

test("pinned: the same command with a fixed version, or null when there is nothing to fix", () => {
  const fix = (text, v) => pinned(text, identify(fromCommand(text)[0].server), v);
  assert.equal(fix("claude mcp add playwright npx @playwright/mcp@latest --headless", "0.0.86"), "claude mcp add playwright npx @playwright/mcp@0.0.86 --headless");
  assert.equal(fix("claude mcp add playwright-mcp -- npx -y playwright-mcp", "1.0.0"), "claude mcp add playwright-mcp -- npx -y playwright-mcp@1.0.0");
  assert.equal(fix("uvx mcp_server_git --repo x", "2025.1.1"), "uvx mcp_server_git==2025.1.1 --repo x");
  assert.equal(fix("npx a@1.0.0", "2.0.0"), null);
  assert.equal(fix("https://mcp.linear.app/sse", "2.0.0"), null);
  assert.equal(fix("npx a", null), null);
});

const item = (signals = [], version = "0.0.86") => ({ title: "Playwright MCP", version, url: "https://duom.cloud/servers/x", signals });
const known = { ruleId: "code.known-vuln", severity: "high", message: "m", evidence: "pkg@1.0.0: GHSA-aaaa-bbbb-cccc" };
const ago = (days) => Date.now() - (days + 0.5) * 86_400_000;
const PIN = { version: "0.0.80", at: ago(8), newest: "0.0.86", newestAt: ago(1), why: "wait" };
// What the site answers: about the servers, and the version it recommends for a package (pin: null when it has none).
const site = (answer, pin = PIN) => async (path, body) => ({ results: body.servers.map(() => (path === "/api/v1/pins" ? (pin ? { state: "ok", pin } : { state: "none" }) : { version: null, vulns: null, ...answer })) });

test("check: says what is wrong before installing, and gives the command with a fixed version only when nothing serious is", async () => {
  const asked = [];
  const api = (it, pin) => (path, body) => (asked.push([path, body.servers]), site({ item: it }, pin)(path, body));
  const good = await check(api(item()), ["claude", "mcp", "add", "playwright", "npx", "@playwright/mcp@latest"]);
  assert.match(good.text, /no problems found/);
  assert.equal(good.high, 0);
  assert.deepEqual(asked, [["/api/v1/audit", [{ key: "npm:@playwright/mcp", version: undefined }]], ["/api/v1/pins", [{ key: "npm:@playwright/mcp" }]]]);
  const bad = await check(api(item([known]), { ...PIN, version: "0.0.87", at: ago(0), why: "fix" }), ["npx -y @playwright/mcp"]);
  assert.match(bad.text, /Known security problem/);
  assert.match(bad.text, /recommends 0\.0\.87 \(out for less than a day\)[^]*npx -y @playwright\/mcp@0\.0\.87\n[^]*fixes a known problem\./);
  assert.equal(bad.high, 1);
  const named = await check(api(item([known]), { ...PIN, version: "0.0.87", at: ago(0), why: "fix", ids: ["GHSA-aaaa-bbbb-cccc", "GHSA-dddd-eeee-ffff", "GHSA-gggg-hhhh-iiii"] }), ["npx -y @playwright/mcp"]);
  assert.match(named.text, /because it fixes a known problem: GHSA-aaaa-bbbb-cccc, GHSA-dddd-eeee-ffff \+1\n/);
  asked.length = 0;
  await check(api(item([{ ...known, ruleId: "code.obfuscated" }])), ["npx -y @playwright/mcp"]);
  assert.equal(asked.length, 1, "no version is looked up for a server with a high risk");
  assert.match((await check(api(null), ["some-package"])).text, /not checked: not in DuoM's list/);
  await assert.rejects(() => check(api(null), ["what", "is", "this"]), /could not be read/);
});

test("check: the version it names has been out for 7 days, not the newest one DuoM checked", async () => {
  const say = async (api) => (await check(api, ["npx -y @playwright/mcp"])).text;
  const wait = await say(site({ item: item() }));
  assert.match(wait, /recommends 0\.0\.80 \(out for 8 days\)[^]*npx -y @playwright\/mcp@0\.0\.80\n[^]*0\.0\.86, has no known problem either, but is too recent \(out for 1 day\)/);
  assert.doesNotMatch(wait, /mcp@0\.0\.86/);
  assert.match(await say(site({ item: item() }, { ...PIN, why: "older", ids: ["MAL-2026-1"] })), /A later version has a known problem: MAL-2026-1\n/);
  const none = await say(site({ item: item() }, null));
  assert.match(none, /installs whatever is newest each time it starts\. No version to recommend was found/);
  const down = await say(async (path, body) => (path === "/api/v1/pins" ? Promise.reject(new Error("down")) : site({ item: item() })(path, body)));
  assert.match(down, /installs whatever is newest each time it starts\. The version to use instead could not be looked up/);
  const odd = await say(site({ item: item() }, { ...PIN, version: "1; rm -rf ~" }));
  for (const text of [none, down, odd]) assert.doesNotMatch(text, /mcp@/, "no version is guessed");
});

test("check: a package DuoM does not list is answered from its newest release, and one its maker gave up on says so", async () => {
  const api = (release) => site({ item: null, release }, { ...PIN, version: "3.0.9" });
  const good = await check(api({ version: "3.1.0", withdrawn: false, vulns: [], vulnLevel: null }), ["npx -y some-mcp"]);
  assert.match(good.text, /partly checked: no known security problems in its newest version, 3\.1\.0/);
  assert.match(good.text, /npx -y some-mcp@3\.0\.9/);
  const gone = await check(api({ version: "0.6.2", withdrawn: true, vulns: [], vulnLevel: null }), ["npx -y some-mcp"]);
  assert.match(gone.text, /No longer supported/);
  assert.doesNotMatch(gone.text, /some-mcp@\d/, "no command for a package to stay away from");
  const bad = await check(api({ version: "3.1.0", withdrawn: false, vulns: ["GHSA-aaaa-bbbb-cccc"], vulnLevel: "high" }), ["npx -y some-mcp"]);
  assert.match(bad.text, /Known security problem[^]*duom\.cloud\/advisory\/GHSA-aaaa-bbbb-cccc/);
  assert.equal(bad.high, 1);
  assert.match((await check(api(null), ["npx -y some-mcp"])).text, /not checked/, "a site that does not send it yet");
});

test("check: PowerShell swallows the -- of claude mcp add, so it is put back in the command to copy", async () => {
  const api = site({ item: item() });
  const add = ["claude", "mcp", "add", "pw"];
  assert.match((await check(api, [...add, "npx", "-y", "@playwright/mcp"])).text, /claude mcp add pw -- npx -y @playwright\/mcp@0\.0\.80/);
  assert.match((await check(api, [...add, "--", "npx", "-y", "@playwright/mcp"])).text, /add pw -- npx -y @playwright/);
  assert.match((await check(api, [...add, "npx", "@playwright/mcp"])).text, /add pw npx @playwright/, "not needed without options");
});

test("check: a word with a space in it keeps its quotes in the command it prints", async () => {
  assert.match((await check(site({ item: item() }), ["npx", "@playwright/mcp", "--dir", "/my files"])).text, /npx @playwright\/mcp@0\.0\.80 --dir "\/my files"/);
});

const setup = (config) => {
  const home = mkdtempSync(join(tmpdir(), "duom-watch-"));
  mkdirSync(join(home, ".claude"));
  writeFileSync(join(home, ".claude.json"), JSON.stringify({ mcpServers: config }));
  return { home, cwd: home, env: {}, platform: "linux" };
};
const PW = { command: "npx", args: ["@playwright/mcp@1.0.0"] };
const answers = (vulns) => async (path, body) => ({ results: body.servers.map((s) => ({ version: s.version ?? null, vulns, vulnLevel: "high", item: null })) });

const many = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`p${i}`, { command: "npx", args: [`pkg-${i}@1.0.0`] }]));
const batch = async (_, { servers }) => {
  if (servers[0].key === "npm:pkg-50") throw new Error("down");
  return { results: servers.map((s) => ({ ...s, item: null, vulns: s.key === "npm:pkg-0" ? ["GHSA-first"] : [] })) };
};

test("a warning never hides a missing lookup or implies that a vulnerable version was clean", async () => {
  const server = { ...PW, env: { API_KEY: "fake-test-secret" } };
  const f = { name: "pw", server, id: identify(server), scope: "project", tool: "T", file: "test.json" };
  const { text } = report([f], [null], { offline: "timeout" });
  assert.match(text, /Secret key in a project file/);
  assert.match(text, /Coverage: not checked: DuoM did not answer/);
  assert.doesNotMatch(text, /fake-test-secret/);
  const bad = await check(answers(["MAL-1"]), ["npx", "pkg@1.0.0"]);
  assert.equal(bad.high, 1);
  assert.match(bad.text, /partly checked[^]*Malware/);
  assert.doesNotMatch(bad.text, /no known security problems/);
});

test("a missed batch never erases earlier warnings or shifts later answers", async () => {
  const found = Object.values(many(101)).map((server) => ({ server, id: identify(server) }));
  for (const api of [batch, async (path, body) => body.servers[0].key === "npm:pkg-50" ? { results: [{}] } : batch(path, body)]) {
    const { results, offline } = await lookup(api, found);
    assert.ok(offline);
    assert.equal(results.length, 101);
    assert.equal(signalsFor(found[0], results[0])[0]?.severity, "high");
    assert.equal(results[49].key, "npm:pkg-49");
    assert.ok(results.slice(50, 100).every((r) => r === null));
    assert.equal(results[100].key, "npm:pkg-100");
  }
});

test("audit asks once for the versions it names: an old server, and an mcp-remote with a known problem", async () => {
  const ctx = setup({ old: { command: "npx", args: ["ordewell@0.17.1"] }, now: { command: "npx", args: ["fresh@2.0.0"] }, far: { command: "npx", args: ["mcp-remote@0.1.15", "https://mcp.example.com/mcp"] } });
  const asked = [];
  const api = async (path, { servers }) => {
    if (path !== "/api/v1/pins") return { results: servers.map(({ key, version = null }) => ({ key, version, vulns: key === "npm:mcp-remote" ? ["GHSA-6xpm-ggf7-wc3p"] : [], vulnLevel: "high", item: key === "npm:mcp-remote" ? null : item([], key === "npm:fresh" ? "2.0.0" : "0.17.12") })) };
    asked.push(servers.map((s) => s.key));
    return { results: servers.map(({ key }) => ({ state: "ok", pin: { ...PIN, version: key === "npm:ordewell" ? "0.17.11" : "0.1.37" } })) };
  };
  const { text } = await audit(api, ctx);
  assert.deepEqual(asked, [["npm:ordewell", "npm:mcp-remote"]]);
  assert.match(text, /Change ordewell@0\.17\.1 to ordewell@0\.17\.11\n/);
  assert.match(text, /Change mcp-remote@0\.1\.15 to mcp-remote@0\.1\.37\n/);
  assert.doesNotMatch(text, /0\.17\.12/);
});

test("watch names the version to change to, by the same rule", async () => {
  const ctx = setup({ pw: PW });
  await turnOn(answers([]), { ...ctx, now: 86_400_000 });
  const told = await run((path, body) => (path === "/api/v1/pins" ? site({}, { ...PIN, version: "1.0.3" }) : answers(["GHSA-new1-new1-new1"]))(path, body), { ...ctx, now: 9 * 86_400_000 });
  assert.match(told, /Known security problem\. Change @playwright\/mcp@1\.0\.0 to @playwright\/mcp@1\.0\.3/);
});

test("watch keeps new warnings after a partial outage and retries only after the cooldown", async () => {
  const ctx = setup(many(51));
  const now = new Date(2026, 1, 1, 12).getTime();
  await assert.rejects(run(batch, { ...ctx, now, baseline: true }), /Nothing was changed/);
  assert.match(await run(batch, { ...ctx, now }), /1 new problem[^]*p0 /);
  const recovered = async (path, body) => body.servers[0].key === "npm:pkg-50" ? answers(["GHSA-last"])(path, body) : batch(path, body);
  assert.equal(await run(recovered, { ...ctx, now: now + 60000 }), null);
  assert.match(await run(recovered, { ...ctx, now: now + 3700000 }), /1 new problem[^]*p50 /);
});

test("watch: settings keep everything else, turning it on twice adds nothing, and off or undo takes out only ours", async () => {
  const ctx = setup({ pw: PW });
  const file = join(ctx.home, ".claude", "settings.json");
  const mine = { model: "opus", hooks: { SessionStart: [{ hooks: [{ type: "command", command: "echo hi" }] }], Stop: [{ hooks: [] }] } };
  writeFileSync(file, JSON.stringify(mine));
  await turnOn(answers([]), ctx);
  await turnOn(answers([]), ctx);
  const on = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(on.hooks.SessionStart.length, 2);
  assert.equal(on.hooks.SessionStart[1].matcher, "startup");
  assert.equal(on.model, "opus");
  assert.ok(isOn(ctx));
  turnOff(ctx);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), mine);
  assert.ok(!existsSync(join(ctx.home, ".duom", "watch")));
  await turnOn(answers([]), ctx);
  undoLast(ctx.home);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), mine);
  assert.throws(() => addHook("{ // note\n}", "x"), /not plain JSON/);
  assert.equal(removeHook("{}\n"), "{}\n");
});

test("watch: quiet about what was there, tells a new problem on three days, once a day for a folder", async () => {
  const ctx = setup({ pw: PW });
  const day = 86_400_000;
  let now = 1_000 * day;
  const at = (vulns, more = {}) => run(answers(vulns), { ...ctx, now, ...more });
  await turnOn(answers(["GHSA-old1-old1-old1"]), { ...ctx, now });
  assert.equal(await at(["GHSA-new1-new1-new1"]), null, "already checked today");
  now += day;
  assert.equal(await at(["GHSA-old1-old1-old1"]), null, "nothing new");
  now += day;
  const told = await at(["GHSA-old1-old1-old1", "GHSA-new1-new1-new1"]);
  assert.match(told, /1 new problem/);
  assert.match(told, /pw \(Claude Code\): Known security problem/);
  assert.match(told, /npx @duom\/cli audit/);
  assert.equal(await at(["GHSA-new1-new1-new1"]), null, "same day");
  writeFileSync(join(ctx.home, ".claude.json"), JSON.stringify({ mcpServers: { pw: PW, added: { command: "npx", args: ["other@2.0.0"] } } }));
  assert.match(await at(["GHSA-new1-new1-new1"]), /1 new problem[^]*added/, "a server added since is looked at right away");
  writeFileSync(join(ctx.home, ".claude.json"), JSON.stringify({ mcpServers: { pw: PW } }));
  for (const again of [true, true, false]) {
    now += day;
    assert.equal(!!(await at(["GHSA-new1-new1-new1"])), again);
  }
});

test("watch: no answer is silent and tried again after an hour, not at every start", async () => {
  const ctx = setup({ pw: PW });
  let now = 5_000 * 86_400_000;
  await turnOn(answers([]), { ...ctx, now });
  now += 86_400_000;
  let calls = 0;
  const down = async () => (calls++, Promise.reject(new Error("offline")));
  assert.equal(await run(down, { ...ctx, now }), null);
  assert.equal(await run(down, { ...ctx, now: now + 60_000 }), null);
  assert.equal(calls, 1);
  assert.match(await run(answers(["GHSA-new1-new1-new1"]), { ...ctx, now: now + 3_700_000 }), /1 new problem/);
});

test("watch: the copy in the home folder runs on its own, says nothing when it fails, and prints one JSON line otherwise", async (t) => {
  const ctx = setup({ pw: PW });
  await turnOn(answers([]), ctx);
  const script = join(ctx.home, ".duom", "watch", "watch-hook.mjs");
  const start = (url, more = {}) =>
    new Promise((done, fail) => {
      const child = execFile(process.execPath, [script], { env: { ...process.env, HOME: ctx.home, USERPROFILE: ctx.home, CLAUDE_CONFIG_DIR: "", CLAUDE_CODE_ENTRYPOINT: "cli", DUOM_API_URL: url, ...more } }, (e, out, err) => (e ? fail(e) : done(out + err)));
      child.stdin.end(JSON.stringify({ cwd: join(ctx.home, "elsewhere") }));
    });
  const asked = [];
  const site = createServer(async (req, res) => {
    let body = "";
    for await (const part of req) body += part;
    asked.push(JSON.parse(body));
    res.end(JSON.stringify(await answers(["GHSA-new1-new1-new1"])("", asked.at(-1))));
  }).listen(0);
  t.after(() => site.close());
  await once(site, "listening");
  const url = `http://127.0.0.1:${site.address().port}`;
  assert.equal(await start(url, { CLAUDE_CODE_ENTRYPOINT: "sdk-cli" }), "", "claude -p shows no message, so nothing is used up");
  assert.equal(asked.length, 0);
  const { systemMessage, ...rest } = JSON.parse(await start(url));
  assert.match(systemMessage, /1 new problem/);
  assert.deepEqual(rest, {});
  assert.equal(asked[0].from, "watch");
  assert.equal(await start(url), "", "same folder, same day");
  writeFileSync(join(ctx.home, ".duom", "watch", "state.json"), "{}");
  assert.equal(await start("http://127.0.0.1:9"), "");
});
