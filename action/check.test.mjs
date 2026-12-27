import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { PROJECT_FILES, check } from "./check.mjs";

const repo = (files) => {
  const dir = mkdtempSync(join(tmpdir(), "duom-check-"));
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), text);
  }
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["add", "-A"], { cwd: dir, stdio: "ignore" });
  return dir;
};
const clean = async (_, { servers }) => ({ results: servers.map((s) => ({ ...s, vulns: [], item: null })) });
const vulnerable = async (_, { servers }) => ({ results: servers.map((s) => ({ ...s, vulns: ["GHSA-x"], item: null })) });
const mcp = (servers) => JSON.stringify({ mcpServers: servers }, null, 2);

// A tag can be moved to other code, a commit cannot. When v1 moves, its commit changes in lib/site.ts and in the four READMEs.
test("our workflows and the examples name actions by commit, and every example the same one of ours", () => {
  const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
  const flows = readdirSync(new URL("../.github/workflows", import.meta.url)).map((f) => ".github/workflows/" + f);
  const readmes = ["README.md", "README.ko.md", "README.ja.md", "README.zh.md"];
  const loose = [...flows, ...readmes, "apps/web/app/[lang]/docs/parts.tsx"].flatMap((p) => [...read(p).matchAll(/^\s*(?:- )?uses: (?!\.\/|\$\{ACTION\})(?!\S+@[0-9a-f]{40} # v\d)(.+)$/gm)].map((m) => p + ": " + m[1]));
  assert.deepEqual(loose, []);
  const ours = new Set([...readmes, "apps/web/lib/site.ts"].map((p) => read(p).match(/studodoum-sys\/DuoM@[^\s"`]+/)?.[0]));
  assert.equal(ours.size, 1, [...ours].join(", "));
});

test("looks for project files only, never the user's own", () => {
  assert.deepEqual(PROJECT_FILES.map((c) => c.file).sort(), [".agents/mcp_config.json", ".codex/config.toml", ".cursor/mcp.json", ".gemini/settings.json", ".mcp.json", ".vscode/mcp.json"]);
});

test("finds config files in subfolders and points at the server's line", async () => {
  const dir = repo({ "apps/web/.mcp.json": mcp({ a: { command: "npx", args: ["pkg@1.0.0"] } }), ".codex/config.toml": '[mcp_servers.b]\ncommand = "npx"\nargs = ["pkg@1.0.0"]\n', "notes.mcp.json": "{}" });
  const r = await check(vulnerable, dir, "high");
  assert.equal(r.failed, 2);
  assert.ok(r.out.some((l) => l.startsWith("::error file=apps/web/.mcp.json,line=3,")));
  assert.ok(r.out.some((l) => l.startsWith("::error file=.codex/config.toml,line=1,")));
  rmSync(dir, { recursive: true, force: true });
});

test("fail-on: high by default, medium includes a committed key, never only warns", async () => {
  const key = "abcd1234efgh5678";
  const dir = repo({ ".mcp.json": mcp({ a: { command: "npx", args: ["pkg@1.0.0"], env: { API_KEY: key } } }) });
  assert.equal((await check(clean, dir, "high")).failed, 0);
  const medium = await check(clean, dir, "medium");
  assert.equal(medium.failed, 1);
  assert.ok(!(medium.out.join() + medium.summary).includes(key)); // the key itself is never printed
  const never = await check(vulnerable, dir, "never");
  assert.equal(never.failed, 0);
  assert.ok(never.out.some((l) => l.startsWith("::warning file=")) && !never.out.some((l) => l.startsWith("::error")));
  rmSync(dir, { recursive: true, force: true });
});

test("a home folder left open warns, and fails only from medium", async () => {
  const dir = repo({ ".mcp.json": mcp({ a: { command: "npx", args: ["pkg@1.0.0", "/Users/me"] } }) });
  const r = await check(clean, dir, "high");
  assert.equal(r.failed, 0);
  assert.ok(r.out.some((l) => l.startsWith("::warning file=.mcp.json,line=3,") && l.includes("home folder") && l.includes("/Users/me")));
  assert.equal((await check(clean, dir, "medium")).failed, 1);
  rmSync(dir, { recursive: true, force: true });
});

test("a hostile server name cannot start a workflow command or break the summary", async () => {
  const dir = repo({ ".mcp.json": mcp({ "x\n::add-mask::y | <img src=x> [a](http://b)": { command: "npx", args: ["pkg@1.0.0"] } }) });
  const r = await check(vulnerable, dir, "high");
  for (const l of r.out.join("\n").split("\n")) assert.ok(!l.trimStart().startsWith("::add-mask"));
  assert.ok(!r.summary.includes("<img") && !r.summary.includes("[a](http"));
  rmSync(dir, { recursive: true, force: true });
});

test("DuoM not answering warns and keeps the local checks; a broken file is named, not quoted", async () => {
  const dir = repo({ ".mcp.json": mcp({ a: { command: "npx", args: ["pkg@1.0.0"] } }), ".vscode/mcp.json": "root:secret" });
  const r = await check(async () => { throw new Error("down"); }, dir, "high");
  assert.equal(r.failed, 0);
  assert.ok(r.out.some((l) => l.includes("could not be reached")) && r.out.some((l) => l.startsWith("::warning file=.vscode/mcp.json")));
  assert.ok(!r.out.join().includes("root:secret"));
  assert.ok(r.summary.includes("| Not checked | a<br>") && !r.summary.includes("| OK |"));
  rmSync(dir, { recursive: true, force: true });
});

test("one failed batch keeps earlier findings and distinguishes partial results from missing ones", async (t) => {
  const servers = Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`s${i}`, { command: "npx", args: [`pkg-${i}@1.0.0`] }]));
  const dir = repo({ ".mcp.json": mcp(servers) });
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const api = async (_, { servers }) => {
    if (servers.length === 1) throw new Error("timeout");
    return { results: servers.map((s, i) => ({ ...s, vulns: i ? [] : ["GHSA-first"], item: null })) };
  };
  const r = await check(api, dir, "high");
  assert.equal(r.failed, 1);
  assert.match(r.summary, /Fails .*s0<br>.*Partly checked.*GHSA-first/);
  assert.match(r.summary, /Partly checked .*s49<br>/);
  assert.match(r.summary, /Not checked .*s50<br>/);
  assert.doesNotMatch(r.summary, /\| OK \||No risk signals found/);
  assert.ok(r.out.some((l) => l.startsWith("::warning::") && l.includes("timeout")));
  assert.equal((await check(api, dir, "never")).failed, 0);
});

test("checking one folder keeps paths from the top of the repository", async () => {
  const dir = repo({ ".mcp.json": mcp({ a: { command: "npx", args: ["pkg@1.0.0"] } }), "app/.mcp.json": mcp({ b: { command: "npx", args: ["pkg@1.0.0"] } }) });
  const r = await check(vulnerable, join(dir, "app"), "high");
  assert.equal(r.failed, 1);
  assert.ok(r.out.some((l) => l.startsWith("::error file=app/.mcp.json,line=3,")));
  rmSync(dir, { recursive: true, force: true });
});

test("no config files: passes", async () => {
  const dir = repo({ "README.md": "x" });
  const r = await check(clean, dir, "high");
  assert.ok(r.failed === 0 && r.summary.includes("No MCP servers found"));
  rmSync(dir, { recursive: true, force: true });
});
