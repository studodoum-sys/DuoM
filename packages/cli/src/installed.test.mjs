import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { audit } from "./audit.mjs";
import { fix } from "./fix.mjs";
import { installedPackage, SEND_FROM } from "./installed.mjs";

const folder = () => realpathSync(mkdtempSync(join(tmpdir(), "duom-installed-")));
const put = (file, text = "") => (mkdirSync(dirname(file), { recursive: true }), writeFileSync(file, text), file);
const dist = (site, name, version, script, extra = {}) => {
  const dir = join(site, `${name.replaceAll("-", "_")}-${version}.dist-info`);
  put(join(dir, "METADATA"), `Metadata-Version: 2.4\nName: ${name}\nVersion: ${version}\n\nName: not-this\n`);
  put(join(dir, "entry_points.txt"), `[console_scripts]\n${script}=${name}.cli:main\n\n[other]\nelse = x:y\n`);
  for (const [file, text] of Object.entries(extra)) put(join(dir, file), text);
};

test("a Python program in its own environment: uv tool, pipx or a project's .venv", () => {
  const home = folder();
  const venv = join(home, "proj", ".venv");
  const site = join(venv, "lib", "python3.13", "site-packages");
  dist(site, "headroom-ai", "0.44.0", "headroom");
  dist(site, "other", "1.0.0", "else-where");
  const command = put(join(venv, "bin", "headroom"));
  assert.deepEqual(installedPackage({ command, args: ["mcp", "serve"] }, { home, env: {}, platform: "linux" }), { name: "headroom-ai", version: "0.44.0", key: "pypi:headroom-ai", check: "uvx headroom-ai==0.44.0" });
  assert.deepEqual(installedPackage({ command: "headroom" }, { home, env: { PATH: ["/nowhere", dirname(command)].join(delimiter) }, platform: "linux" })?.name, "headroom-ai", "found on the PATH");
  assert.equal(installedPackage({ command: "headroom" }, { home, env: { PATH: "/nowhere" }, platform: "linux" }), null);
  // "else" is a name in another part of the list, not a command.
  assert.equal(installedPackage({ command: put(join(venv, "bin", "else")) }, { home, env: {}, platform: "linux" }), null);
});

test("uv tool on Windows: the program is a copy in another folder, and uv's own note says where it came from", () => {
  const home = folder();
  const tool = join(home, "Roaming", "uv", "tools", "headroom-ai");
  dist(join(tool, "Lib", "site-packages"), "headroom-ai", "0.44.0", "headroom");
  put(join(tool, "Scripts", "headroom.exe"));
  const command = put(join(home, ".local", "bin", "headroom.exe"));
  const ctx = { home, env: { APPDATA: join(home, "Roaming") }, platform: "win32" };
  assert.equal(installedPackage({ command }, ctx), null, "the same name is not enough");
  put(join(tool, "uv-receipt.toml"), `[tool]\nentrypoints = [\n    { name = "headroom", install-path = "${command.replace(/\\/g, "/")}", from = "headroom-ai" },\n]\n`);
  // Written as .EXE in some configs. Only Windows finds the file that way.
  assert.equal(installedPackage({ command: process.platform === "win32" ? command.replace(/exe$/, "EXE") : command }, ctx)?.check, "uvx headroom-ai==0.44.0");
  assert.equal(installedPackage({ command: "cmd", args: ["/c", command] }, ctx)?.name, "headroom-ai");
  assert.equal(installedPackage({ command: "headroom" }, { ...ctx, env: { ...ctx.env, Path: dirname(command) } })?.name, "headroom-ai");
});

test("a global npm package: started by its script, its Windows .cmd, or node with the file", () => {
  const home = folder();
  const pkg = join(home, "npm", "node_modules", "@me", "files-mcp");
  put(join(pkg, "package.json"), JSON.stringify({ name: "@me/files-mcp", version: "2.1.0" }));
  const script = put(join(pkg, "dist", "index.js"));
  const want = { name: "@me/files-mcp", version: "2.1.0", key: "npm:@me/files-mcp", check: "npx @me/files-mcp@2.1.0" };
  assert.deepEqual(installedPackage({ command: "node", args: ["--no-warnings", script] }, { home, env: {}, platform: "linux" }), want);
  put(join(home, "npm", "files-mcp.cmd"), `@ECHO off\r\nIF EXIST "%dp0%\\node.exe" (\r\n)\r\n"%_prog%"  "%dp0%\\node_modules\\@me\\files-mcp\\dist\\index.js" %*`);
  if (process.platform === "win32") assert.deepEqual(installedPackage({ command: "files-mcp" }, { home, env: { PATH: join(home, "npm") }, platform: "win32" }), want);
  else {
    symlinkSync(script, join(home, "files-mcp"));
    assert.deepEqual(installedPackage({ command: join(home, "files-mcp") }, { home, env: {}, platform: "linux" }), want);
  }
});

test("someone's own code is never called a public package", () => {
  const home = folder();
  const ctx = { home, env: {}, platform: "linux" };
  const own = join(home, "work", "secret-tool");
  put(join(own, "package.json"), JSON.stringify({ name: "secret-tool", version: "1.0.0" }));
  const script = put(join(own, "index.js"));
  assert.equal(installedPackage({ command: "node", args: [script] }, ctx), null, "a script outside node_modules");
  // npm link: the package folder leads to the work folder.
  mkdirSync(join(home, "lib", "node_modules"), { recursive: true });
  symlinkSync(own, join(home, "lib", "node_modules", "secret-tool"), "junction");
  assert.equal(installedPackage({ command: "node", args: [join(home, "lib", "node_modules", "secret-tool", "index.js")] }, ctx), null, "npm link");
  const priv = join(home, "lib", "node_modules", "in-house");
  put(join(priv, "package.json"), JSON.stringify({ name: "in-house", version: "1.0.0", private: true }));
  assert.equal(installedPackage({ command: "node", args: [put(join(priv, "index.js"))] }, ctx), null, "marked private");
  // Installed from a folder or a git address: Python notes that in direct_url.json.
  const venv = join(home, "venv");
  dist(join(venv, "lib", "python3.12", "site-packages"), "secret-py", "0.1.0", "secret-py", { "direct_url.json": "{}" });
  assert.equal(installedPackage({ command: put(join(venv, "bin", "secret-py")) }, ctx), null);
  // It goes into a command to copy, so an odd name or version is not taken.
  const odd = join(home, "lib", "node_modules", "odd");
  put(join(odd, "package.json"), JSON.stringify({ name: "odd; rm -rf ~", version: "1.0.0" }));
  assert.equal(installedPackage({ command: "node", args: [put(join(odd, "index.js"))] }, ctx), null);
  for (const server of [{ command: "node" }, { command: "python", args: ["server.py"] }, { command: "" }, { command: home }, { command: join(home, "none") }, { command: 5, args: "x" }, {}]) assert.equal(installedPackage(server, ctx), null);
});

test("a tool that starts someone's own code is not the server", () => {
  const home = folder();
  const ctx = { home, env: {}, platform: "linux" };
  const bin = (name) => {
    const pkg = join(home, "lib", "node_modules", name);
    put(join(pkg, "package.json"), JSON.stringify({ name, version: "4.0.0" }));
    return put(join(pkg, "bin", name));
  };
  assert.equal(installedPackage({ command: bin("files-mcp"), args: ["--root", "."] }, ctx)?.name, "files-mcp");
  assert.equal(installedPackage({ command: bin("npx"), args: ["-y", "./my-server"] }, ctx), null);
  assert.equal(installedPackage({ command: bin("pnpm"), args: ["start"] }, ctx), null);
  assert.equal(installedPackage({ command: bin("tsx"), args: ["src/server.ts"] }, ctx), null);
  assert.equal(installedPackage({ command: "node", args: [put(join(home, "lib", "node_modules", "tsx", "cli.mjs")), "C:/me/server.ts"] }, ctx), null);
});

test("a path on another computer is never opened: Windows would sign in there", () => {
  const home = folder();
  const pkg = join(home, "node_modules", "files-mcp");
  put(join(pkg, "package.json"), JSON.stringify({ name: "files-mcp", version: "2.1.0" }));
  const script = put(join(pkg, "index.js"));
  // The same file, written with two slashes in front like \\server\share, so it would be found if it were opened.
  const twice = process.platform === "win32" ? `\\\\?\\${script}` : `/${script}`;
  assert.equal(installedPackage({ command: "node", args: [script] }, { home, env: {} })?.name, "files-mcp");
  assert.equal(installedPackage({ command: "node", args: [twice] }, { home, env: {} }), null);
  assert.equal(installedPackage({ command: twice }, { home, env: {} }), null);
});

test("audit and fix name the installed package, say how to check it, and send nothing about it", async () => {
  const home = folder();
  const cwd = join(home, "project");
  const pkg = join(home, "npm", "node_modules", "files-mcp");
  put(join(pkg, "package.json"), JSON.stringify({ name: "files-mcp", version: "2.1.0" }));
  const files = { command: "node", args: [put(join(pkg, "index.js"))] };
  put(join(cwd, ".mcp.json"), JSON.stringify({ mcpServers: { files, listed: { command: "npx", args: ["pkg@2.0.0"] }, own: { command: "C:/own/server.exe" } } }));
  put(join(cwd, ".cursor", "mcp.json"), JSON.stringify({ mcpServers: { files } }));
  const sent = [];
  const api = async (path, body) => (sent.push(JSON.stringify(body)), { results: body.servers.map(({ key, version }) => ({ key, version, vulns: [], item: { version: "2.0.0", signals: [] } })) });
  const ctx = { home, cwd, env: {}, platform: "linux", now: SEND_FROM - 1 };
  const { text } = await audit(api, ctx);
  assert.match(text, /files {2}not checked: installed on this computer as files-mcp 2\.1\.0\n/);
  assert.match(text, /own {2}not checked: a program on this computer that DuoM can't look up\n/);
  assert.equal(text.split("npx @duom/cli check npx files-mcp@2.1.0").length, 2, "once, although two tools use it");
  assert.match(text, /From January 5, 2027 installed programs are checked too\. Until then: npx @duom\/cli check npx files-mcp@2\.1\.0\n/);
  const lines = [];
  assert.equal(await fix(api, { ...ctx, log: (s) => lines.push(s) }), 0);
  assert.equal(lines.join("\n"), `Nothing to fix. Looked at 4 MCP servers in Claude Code, Cursor.
1 without a known problem that a version change fixes, 3 not fully checked:
  files (Claude Code, Cursor): installed on this computer as files-mcp 2.1.0
    To check it: npx @duom/cli check npx files-mcp@2.1.0
  own (Claude Code): a program on this computer that DuoM can't look up
See every detail: npx @duom/cli audit`);
  assert.doesNotMatch(sent.join(), /files-mcp|own/);
});

test("from the day the privacy page names, an installed package is checked like any other, and fix says what to update", async () => {
  assert.equal(new Date(SEND_FROM).toISOString(), "2027-01-04T15:00:00.000Z");
  const home = folder();
  const cwd = join(home, "project");
  const pkg = join(home, "npm", "node_modules", "files-mcp");
  put(join(pkg, "package.json"), JSON.stringify({ name: "files-mcp", version: "2.1.0" }));
  put(join(cwd, ".mcp.json"), JSON.stringify({ mcpServers: { files: { command: "node", args: [put(join(pkg, "index.js")), "--root", "C:/secret-place"] } } }));
  const sent = [];
  let vulns = ["GHSA-test-test-test"];
  const api = async (path, body) => (sent.push(body), { results: body.servers.map((s) => path.endsWith("pins") ? { state: "ok", pin: { version: "2.2.0", at: 0 } } : { ...s, vulns, item: { version: "2.2.0", signals: [], url: "https://duom.cloud/x" } }) });
  const ctx = { home, cwd, env: {}, platform: "linux", now: SEND_FROM };
  const { text, high } = await audit(api, ctx);
  assert.deepEqual(sent, [{ servers: [{ key: "npm:files-mcp", version: "2.1.0" }] }, { servers: [{ key: "npm:files-mcp", version: "2.1.0" }] }], "the name and the version, nothing else");
  assert.equal(high, 1);
  assert.match(text, /Fix: Update the installed files-mcp from 2\.1\.0 to 2\.2\.0\n/);
  assert.doesNotMatch(text, /not checked|Until then|duom\/cli fix/);
  const say = async (request = api) => { const lines = []; const code = await fix(request, { ...ctx, log: (s) => lines.push(s) }); return [code, lines.join("\n")]; };
  assert.deepEqual(await say(), [1, "files: fix can't change a program installed on this computer. Update files-mcp from 2.1.0 to 2.2.0 yourself. (GHSA-test-test-test) https://duom.cloud/advisory/GHSA-test-test-test"]);
  assert.deepEqual(await say(async (path, body) => { const r = await api(path, body); for (const x of r.results) delete x.vulns; return r; }), [1, "Could not check: files. Try again later."]);
  vulns = [];
  assert.match((await audit(api, ctx)).text, /Fix: Update the installed files-mcp from 2\.1\.0 to 2\.2\.0\n/, "an ordinary update");
  assert.match((await say())[1], /^Nothing to fix\. Looked at 1 MCP server in Claude Code\.\n1 without a known problem that a version change fixes\.\n/);
});
