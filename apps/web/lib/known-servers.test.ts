import assert from "node:assert/strict";
import test from "node:test";
import { listed } from "./derive.ts";
import { launches } from "./install-config.ts";
import { belongs, KNOWN, knownJson, knownName, knownPackage } from "./known-servers.ts";
import { DESC_MAX, parseRepo, validPackage } from "./submit.ts";

test("every known server is listed, has a usable command and stands on the list once", () => {
  assert.equal(new Set(KNOWN.map((k) => knownName(k).toLowerCase())).size, KNOWN.length);
  for (const k of KNOWN) {
    const p = knownPackage(k);
    const json = knownJson(k, "1.2.3");
    assert.equal(parseRepo(`https://github.com/${k.repo}`)?.owner, k.repo.split("/")[0], k.repo);
    assert.ok(!p || validPackage(p.type, p.id), k.repo);
    assert.ok(listed(json) && k.description.length <= DESC_MAX, k.repo);
    assert.equal(launches(json).length, 1, k.repo);
  }
});

test("a command that differs from its package's name", () => {
  const unity = KNOWN.find((k) => k.repo === "CoplayDev/unity-mcp");
  assert.ok(unity);
  const [l] = launches(knownJson(unity, "10.3.0"));
  assert.ok(l.type === "stdio");
  assert.deepEqual([l.command, ...l.args], ["uvx", "--from", "mcpforunityserver==10.3.0", "mcp-for-unity", "--transport", "stdio"]);
});

test("a package belongs to the repository it names, now or before the rename", () => {
  const at = (repo: string) => {
    const k = KNOWN.find((x) => x.repo === repo);
    assert.ok(k);
    return k;
  };
  assert.ok(belongs(at("ahujasid/mcp-for-blender"), [null, "ahujasid/blender-mcp"]));
  assert.ok(!belongs(at("ahujasid/mcp-for-blender"), [null]));
  assert.ok(!belongs(at("czlonkowski/n8n-mcp"), ["someone/else"]));
  // Names no repository: fine for the ones checked by hand, until it names somebody else's.
  assert.ok(belongs(at("sooperset/mcp-atlassian"), [null, null]));
  assert.ok(!belongs(at("sooperset/mcp-atlassian"), [null, "someone/else"]));
});
