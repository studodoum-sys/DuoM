import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { lastAdd, removeItem, undoLast, undoPlan } from "./files.mjs";
import * as fixes from "./fix.mjs";

const api = async (path, { servers }) => ({ results: servers.map(({ key, version }) =>
  path.endsWith("pins") ? { state: "ok", pin: { version: "2.0.0" } }
    : { key, version, item: null, vulns: version === "1.0.0" ? [key === "npm:bad" ? "MAL-1" : "GHSA-test"] : [] }) });
const server = (...args) => ({ command: "npx", args });
const json = (mcpServers) => JSON.stringify({ mcpServers });
const read = (file) => readFileSync(file, "utf8");
function setup(text) {
  const home = mkdtempSync(join(tmpdir(), "duom-fix-"));
  const cwd = join(home, "project");
  const put = (path, data) => {
    const file = join(cwd, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, data);
    return file;
  };
  const file = put(".mcp.json", text);
  const lines = [];
  const run = (options, request = api) => fixes.fix(request, { home, cwd, env: {}, platform: "linux", yes: true, log: (s) => lines.push(s), ...options });
  return { file, home, run, put, output: () => lines.join("\n") };
}

test("fix and undo JSON, JSONC and TOML together, keeping comments, BOM, CRLF and later edits", async () => {
  const old = json({ "pkg@1.0.0": { ...server("pkg@1.0.0"), env: { TOKEN: "pkg@1.0.0" } }, two: server("pkg@1.0.0") });
  const { file, home, run, put, output } = setup(old);
  const code = '\uFEFF{\r\n // ["pkg@1.0.0"]\r\n "servers":{"x":{"command":"npx","args":[/* keep */ "pkg@1.0.0",]}},\r\n}';
  const toml = "other = ['Foo==1.0.0']\r\n[mcp_servers.a]\r\ncommand = 'uvx'\r\nargs = ['Foo==1.0.0'] # keep\r\n";
  const vs = put(".vscode/mcp.json", code);
  const codex = put(".codex/config.toml", toml);
  assert.equal(await run(), 0);
  assert.equal(read(file), old.replaceAll('args":["pkg@1', 'args":["pkg@2'));
  assert.equal(read(vs), code.replace('keep */ "pkg@1', 'keep */ "pkg@2'));
  assert.equal(read(codex), toml.replace("args = ['Foo==1", "args = ['Foo==2"));
  assert.match(output(), /project/);
  assert.match(output(), /https:\/\/duom.cloud\/advisory\/GHSA-test/);
  assert.equal(removeItem("fix", home).length, 0);
  assert.equal(lastAdd(home).length, 3);
  assert.match(undoPlan(lastAdd(home)[0]), /2.0.0.*1.0.0/);
  writeFileSync(file, read(file).replace("pkg@2", "pkg@3").replace("TOKEN", "OTHER"));
  assert.match(undoLast(home).at(-1).result, /left alone/i);
  assert.equal(read(file), old.replace('args":["pkg@1', 'args":["pkg@3').replace("TOKEN", "OTHER"));
  assert.equal(read(vs), code);
  assert.equal(read(codex), toml);
});

test("fix asks once, reads again and skips a changed argument", async () => {
  const old = json({ a: server("pkg@1.0.0"), b: server("pkg@1.0.0") });
  const { file, run, output } = setup(old);
  await run({ yes: false, tty: true, ask: async (q) => {
    assert.equal(q.trim(), "Change these 2 versions? [y/N]");
    writeFileSync(file, old.replace("pkg@1", "pkg@3") + "\n");
    return "y";
  } });
  assert.equal(read(file), old.replace("pkg@1", "pkg@3").replace("pkg@1", "pkg@2") + "\n");
  assert.match(output(), /skipped/i);
});

test("fix changes mcp-remote, leaves malware, tags, ranges and ordinary updates alone", async () => {
  const old = json({ relay: server("mcp-remote@1.0.0", "https://example.org/?key=SECRET"), bad: server("bad@1.0.0"),
    tag: server("pkg@latest"), next: server("pkg@next"), range: server("pkg@^1"), ok: server("pkg@0.9.0") });
  const { file, run, output } = setup(old);
  assert.equal(await run(), 1);
  assert.equal(read(file), old.replace("remote@1", "remote@2"));
  assert.match(output(), /Remove "bad" now.*replace the passwords and keys/);
  assert.doesNotMatch(output(), /SECRET/);
});

for (const mode of ["no terminal", "offline", "pins failed", "no replacement"]) test("fix writes nothing with " + mode, async () => {
  const old = json({ a: server("pkg@1.0.0") });
  const { file, run, output } = setup(old);
  const result = await run({ yes: mode !== "no terminal", tty: false }, async (path, data) => {
    if (mode === "offline" || (mode === "pins failed" && path.endsWith("pins"))) throw Error("SECRET");
    if (mode === "no replacement" && path.endsWith("pins")) return { results: [{ state: "none" }] };
    return api(path, data);
  });
  assert.equal(read(file), old);
  assert.equal(result, mode === "no replacement" ? 0 : 1);
  assert.match(output(), mode === "no terminal" ? /--yes/ : mode === "no replacement" ? /no fixed version/i : /check failed/i);
  assert.doesNotMatch(output(), /SECRET/);
});

test("fix ignores quoted TOML comments and preserves unrelated settings", async () => {
  const { put, run } = setup("{}");
  const old = '[mcp_servers.x]\ncommand="npx"\nargs=[\n # "pkg@1.0.0"\n "pkg@1.0.0"\n]\n[other]\nargs=["pkg@1.0.0"]';
  const file = put(".codex/config.toml", old);
  await run();
  assert.equal(read(file), old.replace('\n "pkg@1', '\n "pkg@2'));
});

test("fix does not write any file if even an ordinary update lookup fails", async () => {
  const old = json({ a: server("pkg@1.0.0"), b: server("other@0.9.0") });
  const { file, run } = setup(old);
  assert.equal(await run({}, async (path, data) => {
    const response = await api(path, data);
    if (path.endsWith("pins")) response.results[1] = { state: "error" };
    else response.results[1].item = { version: "2.0.0", signals: [] };
    return response;
  }), 1);
  assert.equal(read(file), old);
});

test("fix skips an unverifiable file, still fixes another, and uses a singular prompt", async () => {
  const { file, run, put, output } = setup(json({ a: server("pkg@1.0.0") }));
  const old = '{"servers":{"b":{"command":"npx","args":["pkg@1.0.\\u0030"]}}}';
  const vs = put(".vscode/mcp.json", old);
  await run();
  assert.match(read(file), /pkg@2/);
  assert.equal(read(vs), old);
  assert.match(output(), /verify/);
  await run({ yes: false, tty: true, ask: async (q) => {
    assert.equal(q.trim(), "Change this version? [y/N]");
    return "n";
  } });
});

test("fix rejects a mismatched advisory version and malformed answers", async () => {
  for (const bad of [{ version: "3.0.0" }, { vulns: "oops" }, { error: "SECRET" }]) {
    const old = json({ a: server("pkg@1.0.0") });
    const { run, file, output } = setup(old);
    assert.equal(await run({}, async (path, data) => {
      const response = await api(path, data);
      if (path.endsWith("audit")) Object.assign(response.results[0], bad);
      return response;
    }), 1);
    assert.equal(read(file), old);
    assert.match(output(), /check failed/i);
    assert.doesNotMatch(output(), /SECRET/);
  }
});

test("fix leaves the relay alone when its advisory reports malware", async () => {
  const old = json({ a: server("mcp-remote@1.0.0", "https://example.org") });
  const { run, file, output } = setup(old);
  assert.equal(await run({}, async (path, data) => {
    const response = await api(path, data);
    if (path.endsWith("audit")) response.results[1].vulns.push("MAL-2");
    else return { results: [{ state: "failed" }] };
    return response;
  }), 1);
  assert.equal(read(file), old);
  assert.match(output(), /MAL-2.*replace the passwords/);
  assert.match(output(), /check failed/i);
});

test("fix warns about malware in an unpinned release without changing the tag", async () => {
  const old = json({ a: server("bad@latest") });
  const { run, file, output } = setup(old);
  assert.equal(await run({}, async () => ({ results: [{ item: null, release: { version: "1.0.0", vulns: ["MAL-3"] } }] })), 1);
  assert.match(output(), /MAL-3.*replace the passwords/);
  assert.equal(read(file), old);
});

test("fix does not change a matching dependency argument when the main package changed", async () => {
  const old = json({ a: { command: "uvx", args: ["--with", "foo==1.0.0", "foo==1.0.0"] } });
  const { file, run } = setup(old);
  await run();
  assert.equal(read(file), old.replace('1.0.0"]', '2.0.0"]'));
});

test("fix refuses a file that cannot round trip as UTF-8", async () => {
  const old = Buffer.concat([Buffer.from('// '), Buffer.from([255]), Buffer.from('\n' + json({ a: server("pkg@1.0.0") }))]);
  const { file, run } = setup(old);
  assert.equal(await run(), 1);
  assert.deepEqual(readFileSync(file), old);
});
