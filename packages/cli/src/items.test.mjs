import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

test("a skill brings the skills it needs, once, and not those already in place", async () => {
  const skill = (slug, needs) => ({ name: `skill/a/b/${slug}`, type: "skill", title: slug, version: "1", signals: [], needs, skill: { folder: `.claude/skills/${slug}`, files: [] } });
  const items = { "grill-me": skill("grill-me", ["skill/a/b/grilling", "skill/a/b/domain"]), grilling: skill("grilling", ["skill/a/b/domain"]), domain: skill("domain", []) };
  const server = createServer((req, res) => res.end(JSON.stringify(items[new URL(req.url, "http://x").pathname.split("/").at(-1)])));
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  process.env.DUOM_API_URL = `http://127.0.0.1:${server.address().port}`;
  try {
    const { prepare } = await import("./items.mjs");
    const cwd = mkdtempSync(join(tmpdir(), "duom-needs-"));
    const names = async () => (await prepare("skill/a/b/grill-me", "claude-code", { cwd, home: cwd })).map((s) => s.info.title);
    assert.deepEqual(await names(), ["grill-me", "grilling", "domain"]);
    mkdirSync(join(cwd, ".claude/skills/grilling"), { recursive: true });
    assert.deepEqual(await names(), ["grill-me", "domain"]);
    assert.ok(!existsSync(join(cwd, ".claude/skills/domain"))); // prepare only looks
  } finally {
    server.close();
    delete process.env.DUOM_API_URL;
  }
});
