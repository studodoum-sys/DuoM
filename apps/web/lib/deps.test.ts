import { test } from "node:test";
import assert from "node:assert/strict";
import { depSignals, directDeps, fixedOnlyInNewerMajor } from "./deps.ts";

test("direct dependencies from deps.dev", () => {
  const node = (relation: string, system: string, name: string, version: string) => ({ relation, versionKey: { system, name, version } });
  const deps = directDeps({ nodes: [node("SELF", "NPM", "x", "1.0.0"), node("DIRECT", "NPM", "zod", "3.25.76"), node("INDIRECT", "NPM", "a", "1.0.0"), node("DIRECT", "NPM", "hono", "4.6.14")] });
  assert.deepEqual(deps, [{ system: "npm", name: "zod", version: "3.25.76" }, { system: "npm", name: "hono", version: "4.6.14" }]);
  assert.equal(directDeps({ error: "not found" }), null);
});

test("a fix only in a newer major is a note; a small update, no fix or malware stays a signal", () => {
  const zod = { system: "npm", name: "zod", version: "3.25.76" } as const;
  const adv = (...fixed: string[]) => ({ affected: [{ package: { name: "zod", ecosystem: "npm" }, ranges: [{ type: "SEMVER", events: [{ introduced: "0" }, ...fixed.map((f) => ({ fixed: f }))] }] }] });
  assert.equal(fixedOnlyInNewerMajor(adv("4.6.6"), zod), true);
  assert.equal(fixedOnlyInNewerMajor(adv("3.25.80", "4.6.6"), zod), false, "a fix in the installed major exists");
  assert.equal(fixedOnlyInNewerMajor(adv(), zod), false, "no fix");
  assert.equal(fixedOnlyInNewerMajor({ affected: [{ package: { name: "other", ecosystem: "npm" }, ranges: [{ events: [{ fixed: "9.0.0" }] }] }] }, zod), false, "another package");
  assert.equal(fixedOnlyInNewerMajor(null, zod), false, "OSV gave no answer");

  const deps = [zod, { system: "npm", name: "hono", version: "4.6.14" } as const];
  const major = depSignals(deps, new Map([["npm:zod@3.25.76", [{ id: "GHSA-mrhx-c7xc-m3w5", majorOnly: true }]]]));
  assert.deepEqual(major.map((s) => [s.ruleId, s.severity, s.evidence]), [["code.dep-vuln-major", "info", "zod@3.25.76: GHSA-mrhx-c7xc-m3w5"]]);
  const both = depSignals(deps, new Map([["npm:zod@3.25.76", [{ id: "GHSA-a", majorOnly: true }]], ["npm:hono@4.6.14", [{ id: "GHSA-b", majorOnly: false }]]]));
  assert.deepEqual(both.map((s) => [s.ruleId, s.severity]), [["code.dep-vuln", "low"], ["code.dep-vuln-major", "info"]]);
  assert.equal(depSignals(deps, new Map([["npm:hono@4.6.14", [{ id: "MAL-2026-1", majorOnly: false }]]]))[0].severity, "high");
  assert.deepEqual(depSignals(deps, new Map()), []);
});
