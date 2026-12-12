import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addJson, addToml, lastAdd, recordDir, removeItem, removeJson, removeRule, removeToml, resolvePath, undoLast, undoPlan, writeWithBackup } from "./files.mjs";
import { claudeStart, mergeRule, safeJoin } from "./items.mjs";
import { mkdirSync } from "node:fs";

test("paths per platform", () => {
  const path = { default: "~/.config/Code/User/mcp.json", win32: "%APPDATA%/Code/User/mcp.json" };
  assert.equal(resolvePath(path, { platform: "linux", home: "/h" }), "/h/.config/Code/User/mcp.json");
  assert.equal(resolvePath(path, { platform: "win32", home: "C:/h", env: { APPDATA: "C:/h/AppData/Roaming" } }), "C:/h/AppData/Roaming/Code/User/mcp.json");
});

test("json: adds, keeps other keys, refuses duplicates and comments", () => {
  const out = addJson('{"theme":"dark","mcpServers":{"a":{}}}', "mcpServers", "b", { command: "npx" });
  assert.deepEqual(JSON.parse(out), { theme: "dark", mcpServers: { a: {}, b: { command: "npx" } } });
  assert.deepEqual(JSON.parse(addJson(null, "servers", "b", { url: "u" })), { servers: { b: { url: "u" } } });
  assert.throws(() => addJson(out, "mcpServers", "b", {}), /already configured/);
  assert.throws(() => addJson('{ // c\n}', "mcpServers", "b", {}), /not plain JSON/);
});

test("toml: appends, refuses duplicates", () => {
  const out = addToml('model = "x"\n', "b", '[mcp_servers.b]\ncommand = "npx"');
  assert.equal(out, 'model = "x"\n\n[mcp_servers.b]\ncommand = "npx"\n');
  assert.throws(() => addToml(out, "b", "x"), /already configured/);
  assert.equal(addToml(null, "c", "[mcp_servers.c]"), "[mcp_servers.c]\n");
});

test("backup then undo restores the old file, or removes a new one", () => {
  const home = mkdtempSync(join(tmpdir(), "duom-"));
  const f = join(home, "cfg.json");
  writeFileSync(f, "old");
  writeWithBackup(f, "new", { server: "a/b", client: "cursor" }, home);
  assert.equal(readFileSync(f, "utf8"), "new");
  const g = join(home, "sub", "made.json");
  writeWithBackup(g, "created", { server: "a/c", client: "gemini" }, home);
  assert.equal(undoLast(home)[0].server, "a/c");
  assert.equal(existsSync(g), false);
  assert.equal(undoLast(home)[0].server, "a/b");
  assert.equal(readFileSync(f, "utf8"), "old");
  assert.equal(undoLast(home), null);
});

test("a stack is undone as one: folder removed, file restored", () => {
  const home = mkdtempSync(join(tmpdir(), "duom-"));
  const f = join(home, "AGENTS.md");
  writeFileSync(f, "# mine\n");
  writeWithBackup(f, mergeRule("# mine\n", "rule/x", "<!-- duom:rule/x -->\nX\n<!-- /duom:rule/x -->"), { item: "rule/x", group: "g1" }, home);
  const dir = join(home, ".agents", "skills", "s");
  mkdirSync(dir, { recursive: true });
  recordDir(dir, { item: "skill/o/r/s", group: "g1" }, home);
  writeFileSync(join(dir, "SKILL.md"), "x");
  assert.equal(undoLast(home).length, 2);
  assert.equal(existsSync(dir), false);
  assert.equal(readFileSync(f, "utf8"), "# mine\n");
  assert.equal(undoLast(home), null);
});

test("rules merge once; skill paths cannot escape their folder", () => {
  const block = "<!-- duom:rule/x -->\nX\n<!-- /duom:rule/x -->";
  assert.equal(mergeRule(null, "rule/x", block), block + "\n");
  assert.equal(mergeRule("# A\n\n\n", "rule/x", block), "# A\n\n" + block + "\n");
  assert.throws(() => mergeRule(block, "rule/x", block), /already in that file/);
  assert.ok(safeJoin("/tmp/s", "scripts/a.py").endsWith(join("s", "scripts", "a.py")));
  assert.throws(() => safeJoin("/tmp/s", "../../.ssh/authorized_keys"), /outside/);
  assert.throws(() => safeJoin("/tmp/s", "/etc/passwd"), /outside/);
});

test("undo takes out only duom's block or entry and keeps later edits", () => {
  const home = mkdtempSync(join(tmpdir(), "duom-"));
  const rules = join(home, "AGENTS.md");
  const block = "<!-- duom:rule/x -->\nX\n<!-- /duom:rule/x -->";
  writeFileSync(rules, "# mine\n");
  writeWithBackup(rules, mergeRule("# mine\n", "rule/x", block), { item: "rule/x" }, home, { kind: "rule", name: "rule/x" });
  writeFileSync(rules, readFileSync(rules, "utf8") + "\n# added by hand later\n");
  const cfg = join(home, "mcp.json");
  writeFileSync(cfg, '{"mcpServers":{"mine":{}}}');
  writeWithBackup(cfg, addJson(readFileSync(cfg, "utf8"), "mcpServers", "b", { url: "u" }), { item: "x/b" }, home, { kind: "json", key: "mcpServers", name: "b" });
  const toml = join(home, "config.toml");
  writeFileSync(toml, 'model = "x"\n\n[mcp_servers.keep]\ncommand = "a"\n');
  const added = addToml(readFileSync(toml, "utf8"), "b", '[mcp_servers.b]\ncommand = "npx"\n\n[mcp_servers.b.env]\nK = "v"');
  writeWithBackup(toml, added + '\n[other]\nz = 1\n', { item: "x/c" }, home, { kind: "toml", name: "b" });

  assert.equal(removeItem("x/c", home).length, 1);
  assert.equal(readFileSync(toml, "utf8"), 'model = "x"\n\n[mcp_servers.keep]\ncommand = "a"\n\n[other]\nz = 1\n');
  undoLast(home);
  assert.deepEqual(JSON.parse(readFileSync(cfg, "utf8")), { mcpServers: { mine: {} } });
  undoLast(home);
  assert.equal(readFileSync(rules, "utf8"), "# mine\n\n# added by hand later\n");
  assert.equal(removeItem("rule/x", home).length, 0);
});

test("a file duom created goes away on undo; CLAUDE.md keeps reading AGENTS.md", () => {
  const home = mkdtempSync(join(tmpdir(), "duom-"));
  const block = "<!-- duom:rule/x -->\nX\n<!-- /duom:rule/x -->";
  // No CLAUDE.md, an AGENTS.md: the new CLAUDE.md imports it first.
  const start = claudeStart(null, "# team rules\n", "rule/x");
  assert.equal(start, "@AGENTS.md\n");
  const f = join(home, "CLAUDE.md");
  writeWithBackup(f, mergeRule(start, "rule/x", block), { item: "rule/x" }, home, { kind: "rule", name: "rule/x" });
  assert.equal(readFileSync(f, "utf8"), "@AGENTS.md\n\n" + block + "\n");
  undoLast(home);
  assert.equal(existsSync(f), false);
  // The rule is already in an AGENTS.md that CLAUDE.md imports: refused, not read twice.
  assert.throws(() => claudeStart("@AGENTS.md\n", block, "rule/x"), /already in AGENTS.md/);
  assert.equal(claudeStart("# mine\n", block, "rule/x"), "# mine\n");
  assert.equal(claudeStart(null, null, "rule/x"), null);
});

test("remove helpers leave unknown names alone", () => {
  assert.equal(removeRule("# a\n", "rule/x"), "# a\n");
  assert.equal(removeToml("[mcp_servers.bb]\n", "b"), "[mcp_servers.bb]\n");
  assert.equal(removeJson('{"a":1}', "mcpServers", "b"), '{"a":1}');
});

test("lastAdd only looks: it lists the last add's group, and undo then takes out just that", () => {
  const home = mkdtempSync(join(tmpdir(), "duom-"));
  const a = join(home, "a", "AGENTS.md");
  const b = join(home, "b", "AGENTS.md");
  writeWithBackup(a, "<!-- duom:rule/a -->\nA\n<!-- /duom:rule/a -->\n", { item: "rule/a", group: "g1", cwd: join(home, "a") }, home, { kind: "rule", name: "rule/a" });
  const dir = join(home, "b", ".agents", "skills", "s");
  mkdirSync(dir, { recursive: true });
  recordDir(dir, { item: "skill/o/r/s", group: "g2", cwd: join(home, "b") }, home);
  writeWithBackup(b, "<!-- duom:rule/b -->\nB\n<!-- /duom:rule/b -->\n", { item: "rule/b", group: "g2", cwd: join(home, "b") }, home, { kind: "rule", name: "rule/b" });
  const last = lastAdd(home);
  assert.deepEqual(last.map((e) => e.item), ["rule/b", "skill/o/r/s"]);
  assert.equal(last.at(-1).cwd, join(home, "b"));
  assert.match(undoPlan(last[0]), /take it out of .*AGENTS\.md \(the file goes/);
  assert.match(undoPlan(last[1]), /delete the folder/);
  assert.equal(existsSync(dir), true, "looking changes nothing");
  assert.equal(lastAdd(home).length, 2, "looking twice gives the same answer");
  assert.equal(undoLast(home).length, 2);
  assert.equal(existsSync(a), true, "the other folder's add stays");
  assert.deepEqual(lastAdd(home).map((e) => e.item), ["rule/a"]);
});
