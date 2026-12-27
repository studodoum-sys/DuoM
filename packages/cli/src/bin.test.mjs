// The real command on the real system: every tool's file where this system keeps it, in a home folder with a space in its name.
// The other tests only pretend to be another system; CI runs this one on Linux, macOS and Windows.
import assert from "node:assert/strict";
import { exec, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/duom.mjs", import.meta.url));
let server, env, home, cwd;

before(async () => {
  home = join(mkdtempSync(join(tmpdir(), "duom-bin-")), "Jane Doe");
  cwd = join(home, "my project");
  mkdirSync(cwd, { recursive: true });
  // A DuoM that knows one problem, in pkg 1.0.0.
  server = createServer(async (req, res) => {
    if (req.method === "GET") {
      const path = { default: "~/.config/Code/User/mcp.json", win32: "%APPDATA%/Code/User/mcp.json", darwin: "~/Library/Application Support/Code/User/mcp.json" };
      const option = { option: "npx", runs: "npx -y pkg@2.0.0", launch: { type: "stdio", command: "npx", args: ["-y", "pkg@2.0.0"], env: [] }, file: { format: "json", key: "servers", path }, entry: { command: "npx", args: ["-y", "pkg@2.0.0"] } };
      return res.setHeader("content-type", "application/json").end(JSON.stringify({ name: "io.test/pkg", type: "mcp", title: "Pkg", version: "2.0.0", signals: [], options: [option] }));
    }
    let body = "";
    for await (const part of req) body += part;
    const { servers } = JSON.parse(body);
    const results = servers.map(({ key, version }) => (req.url.endsWith("pins") ? { state: "ok", pin: { version: "2.0.0" } } : { key, version, item: null, vulns: version === "1.0.0" ? ["GHSA-test"] : [] }));
    res.setHeader("content-type", "application/json").end(JSON.stringify({ results }));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const { CLAUDE_CONFIG_DIR, CODEX_HOME, ...own } = process.env;
  env = { ...own, HOME: home, USERPROFILE: home, APPDATA: join(home, "AppData", "Roaming"), LOCALAPPDATA: join(home, "AppData", "Local"), DUOM_API_URL: `http://127.0.0.1:${server.address().port}`, DUOM_TEST: "1" };
});
after(() => server.close());

const finished = (child, input) =>
  new Promise((done) => {
    let text = "";
    child.stdout.on("data", (d) => (text += d));
    child.stderr.on("data", (d) => (text += d));
    child.on("close", (code) => done({ code, text }));
    child.stdin.end(input);
  });
const duom = (...args) => finished(spawn(process.execPath, [BIN, ...args], { cwd, env }));

const APPS = { win32: ["AppData", "Roaming"], darwin: ["Library", "Application Support"] }[process.platform] ?? [".config"];
function putAll() {
  const json = (key) => `{\n  // mine\n  "${key}": { "one": { "command": "npx", "args": ["-y", "pkg@1.0.0"], "env": { "KEY": "pkg@1.0.0" } } }\n}\n`;
  const files = [
    [join(home, ".claude.json"), JSON.stringify({ mcpServers: { one: { command: "npx", args: ["pkg@1.0.0"] } } })],
    [join(home, ...APPS, "Claude", "claude_desktop_config.json"), json("mcpServers")],
    [join(home, ...APPS, "Code", "User", "mcp.json"), json("servers")],
    [join(home, ".cursor", "mcp.json"), json("mcpServers").replaceAll("\n", "\r\n")],
    [join(home, ".codex", "config.toml"), '[mcp_servers.one]\ncommand = "npx"\nargs = ["pkg@1.0.0"] # mine\n'],
    [join(cwd, ".mcp.json"), json("mcpServers")],
    ...(process.platform === "win32" ? [[join(home, "AppData", "Local", "Packages", "Claude_pzs8sxrjxfjjc", "LocalCache", "Roaming", "Claude", "claude_desktop_config.json"), json("mcpServers")]] : []),
  ];
  for (const [file, text] of files) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return files;
}

test("audit, fix and undo find every tool's file on this system", async () => {
  const files = putAll();
  const seen = await duom("audit");
  assert.match(seen.text, new RegExp(`\\n${files.length} MCP servers: ${files.length} to fix`), seen.text);

  const asked = await duom("fix");
  assert.equal(asked.code, 1, "nobody there to ask");
  for (const [file, text] of files) assert.equal(readFileSync(file, "utf8"), text, `${file} before the yes`);

  const fixed = await duom("fix", "--yes");
  assert.equal(fixed.code, 0, fixed.text);
  for (const [file, text] of files) {
    const at = text.indexOf("pkg@1.0.0");
    assert.equal(readFileSync(file, "utf8"), text.slice(0, at) + "pkg@2.0.0" + text.slice(at + 9), file);
  }
  const undone = await duom("undo", "--yes");
  assert.equal(undone.code, 0, undone.text);
  for (const [file, text] of files) assert.equal(readFileSync(file, "utf8"), text, `${file} after undo`);
});

test("add writes to VS Code's file on this system, and names that file before it asks", async () => {
  const file = join(home, ...APPS, "Code", "User", "mcp.json");
  rmSync(dirname(file), { recursive: true, force: true });
  const asked = await duom("add", "io.test/pkg", "--client", "vscode");
  assert.ok(asked.text.includes(`Config file: ${file}`), asked.text);
  assert.equal(existsSync(file), false);
  const added = await duom("add", "io.test/pkg", "--client", "vscode", "--yes");
  assert.equal(added.code, 0, added.text);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), { servers: { pkg: { command: "npx", args: ["-y", "pkg@2.0.0"] } } });
  assert.equal((await duom("undo", "--yes")).code, 0);
  assert.equal(existsSync(file), false, "it was not there before");
});

test("watch puts in a hook that this system's shell can run, and takes it out", async () => {
  putAll();
  mkdirSync(join(home, ".claude"), { recursive: true });
  const settings = join(home, ".claude", "settings.json");
  writeFileSync(settings, "{}\n");
  const on = await duom("watch");
  assert.equal(on.code, 0, on.text);
  const { command } = JSON.parse(readFileSync(settings, "utf8")).hooks.SessionStart[0].hooks[0];
  const state = join(home, ".duom", "watch", "state.json");
  // A new day: the hook looks again.
  writeFileSync(state, JSON.stringify({ ...JSON.parse(readFileSync(state, "utf8")), day: "", checked: {}, told: {} }));
  const run = await finished(exec(command, { cwd, env }), JSON.stringify({ cwd }));
  assert.equal(run.code, 0, run.text);
  assert.match(run.text, /pkg|one/, "it tells about the problem");
  assert.equal((await duom("watch", "off")).code, 0);
  assert.equal(readFileSync(settings, "utf8").includes(".duom"), false);
});
