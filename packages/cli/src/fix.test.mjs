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
  assert.match(output(), mode === "no terminal" ? /--yes/ : mode === "no replacement" ? /no fixed version/i : mode === "offline" ? /check failed/i : /Could not check: a/);
  assert.doesNotMatch(output(), /SECRET/);
});

test("fix ignores quoted TOML comments and preserves unrelated settings", async () => {
  const { put, run } = setup("{}");
  const old = '[mcp_servers.x]\ncommand="npx"\nargs=[\n # "pkg@1.0.0"\n "pkg@1.0.0"\n]\n[other]\nargs=["pkg@1.0.0"]';
  const file = put(".codex/config.toml", old);
  await run();
  assert.equal(read(file), old.replace('\n "pkg@1', '\n "pkg@2'));
});

test("fix skips only the ordinary update whose lookup failed", async () => {
  const old = json({ a: server("pkg@1.0.0"), b: server("other@0.9.0") });
  const { file, run, output } = setup(old);
  assert.equal(await run({}, async (path, data) => {
    const response = await api(path, data);
    if (path.endsWith("pins")) response.results[1] = { state: "failed" };
    else response.results[1].item = { version: "2.0.0", signals: [] };
    return response;
  }), 1);
  assert.equal(read(file), old.replace("pkg@1", "pkg@2"));
  assert.match(output(), /Could not check: b\. Try again later\./);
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
    assert.match(output(), /Could not check: a/);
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
  assert.doesNotMatch(output(), /Nothing to fix/);
});

test("nothing to fix: says how many servers it looked at, where, and how many it could not check", async () => {
  const say = async (servers, request) => { const { run, output } = setup(json(servers)); assert.equal(await run({}, request), 0); return output(); };
  assert.equal(await say({}), "No MCP servers found in the settings of your AI tools or in this folder, so there is nothing to fix.");
  const listed = async (path, data) => { const r = await api(path, data); for (const x of r.results) x.item = { version: "2.0.0", signals: [] }; return r; };
  assert.equal(await say({ a: server("pkg@2.0.0") }, listed), "Nothing to fix. Looked at 1 MCP server in Claude Code.\n1 without a known problem that a version change fixes.\nSee every detail: npx @duom/cli audit");
  assert.match(await say({ a: server("pkg@2.0.0"), own: { command: "C:/own/server.exe" } }, listed), /^Nothing to fix\. Looked at 2 MCP servers in Claude Code\.\n1 without a known problem that a version change fixes, 1 not fully checked:\n  own \(Claude Code\): a program on this computer that DuoM can't look up\n/);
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

test("fix names failed audit results and still offers the checked server", async () => {
  const old = json({ a: server("a@1.0.0"), b: server("b@1.0.0"), c: server("c@1.0.0") });
  const { run, file, output } = setup(old);
  assert.equal(await run({}, async (path, data) => {
    if (path.endsWith("pins")) return api(path, data);
    return { results: [{ error: "SECRET" }, null, (await api(path, data)).results[2]] };
  }), 1);
  assert.match(output(), /Could not check: a, b\. Try again later\./);
  assert.doesNotMatch(output(), /SECRET/);
  assert.equal(read(file), old.replace("c@1", "c@2"));
});

test("fix names only unchecked pins, including the relay for a private address", async () => {
  const old = json({ npm: server("a@1.0.0"), py: { command: "uvx", args: ["foo==1.0.0"] },
    via: server("mcp-remote@1.0.0", "https://x:y@example.org"), local: { command: "node" },
    image: { command: "docker", args: ["run", "abc:1.0.0"] }, private: { url: "https://x:y@example.org" },
    range: server("c@^1"), tag: server("pkg@next") });
  const { run, output } = setup(old);
  assert.equal(await run({}, async (_, { servers }) => ({ results: servers.map(() => ({ item: null, vulns: null })) })), 1);
  assert.equal(output(), "Could not check: npm, py, via. Try again later.");
});

test("undo names the backup if it cannot verify the current file", async () => {
  const { file, home, run } = setup(json({ a: server("a@1.0.0") }));
  await run();
  writeFileSync(file, "{");
  const [entry] = undoLast(home);
  assert.ok(entry.result.includes(entry.backup));
  assert.equal(read(file), "{");
});

test("fix reports a failed public address check and keeps other fixes", async () => {
  const old = json({ remote: { url: "https://example.org" }, good: server("pkg@1.0.0") });
  const { run, output, file } = setup(old);
  assert.equal(await run({}, async (path, data) => {
    const response = await api(path, data);
    if (path.endsWith("audit")) response.results[0] = { error: "unavailable" };
    return response;
  }), 1);
  assert.match(output(), /Could not check: remote\./);
  assert.equal(read(file), old.replace("pkg@1", "pkg@2"));
});

test("fix previews each starting version and relay before asking, without saving gains", async () => {
  const { run, output, home } = setup(json({ a: server("x@1.0.0"), b: server("x@1.1.0"), relay: server("mcp-remote@1.0.0", "https://example.org") }));
  const gains = [{ hosts: ["a.example", "b.example", "*", "d", "e"], runs: ["npx.cmd"] },
    { hosts: [], runs: [] }, { hosts: [], runs: ["*"] }];
  let asked;
  const result = await run({ yes: false, tty: true, ask: async () => {
    assert.deepEqual(asked, [{ key: "npm:x", version: "1.0.0" }, { key: "npm:x", version: "1.1.0" }, { key: "npm:mcp-remote", version: "1.0.0" }]);
    assert.match(output(), /a: x@1.0.0.*\n +new address: a.example, b.example, one decided while it runs \(\+2 more\)\n +new program: npx.cmd\n +b: x@1.1.0.*\n +nothing new to connect to or run in its code\n +relay: .*\n +new program: one decided while it runs$/);
    return "y";
  } }, async (path, data) => {
    const response = await api(path, data);
    if (path.endsWith("pins")) {
      asked = data.servers;
      response.results.forEach((r, i) => r.gains = gains[i]);
    } else response.results[1].vulns = ["GHSA-other"];
    return response;
  });
  assert.equal(result, 0);
  assert.doesNotMatch(JSON.stringify(lastAdd(home)), /a.example/);
});

test("fix bounds untrusted gains and ignores malformed or absent comparisons", async () => {
  const { run, output } = setup(json({ a: server("a@1.0.0"), b: server("b@1.0.0"), c: server("c@1.0.0") }));
  await run({}, async (path, data) => {
    const response = await api(path, data);
    if (path.endsWith("pins")) {
      response.results[0].gains = { hosts: ["a\u001b\u202e.test", "x".repeat(500)], runs: [] };
      response.results[1].gains = { hosts: ["ignored"], runs: [42] };
    }
    return response;
  });
  assert.match(output(), /new address: a.test, x/);
  assert.doesNotMatch(output(), /\u001b|\u202e|x{100}|ignored|nothing new|new program/);
});

test("fix says when only the package's maker has published the problem", async () => {
  const from = (makerOnly, makerSince) => async (path, body) => {
    const answer = await api(path, body);
    return path.endsWith("pins") ? answer : { results: answer.results.map((r) => ({ ...r, makerOnly, makerSince })) };
  };
  const text = async (makerOnly, makerSince) => {
    const { run, output } = setup(json({ a: server("pkg@1.0.0") }));
    assert.equal(await run({}, from(makerOnly, makerSince)), 0);
    return output();
  };
  assert.match(await text(["GHSA-test"]), /GHSA-test\n {4}from its maker's own advisory, not on OSV \(the public list\) yet\n/);
  for (const none of [[], undefined, "GHSA-test"]) assert.doesNotMatch(await text(none), /OSV/);
  const at = new Date(Date.now() - 62 * 86_400_000).toISOString();
  assert.match(await text(["GHSA-test"], { "GHSA-test": at }), /\(the public list\) yet, published 62 days ago\n/);
});
