import { test } from "node:test";
import assert from "node:assert/strict";
import { depSignal, directDeps } from "./deps.ts";

test("direct dependencies from deps.dev, one low signal for the vulnerable ones", () => {
  const node = (relation: string, system: string, name: string, version: string) => ({ relation, versionKey: { system, name, version } });
  const deps = directDeps({ nodes: [node("SELF", "NPM", "x", "1.0.0"), node("DIRECT", "NPM", "zod", "3.25.76"), node("INDIRECT", "NPM", "a", "1.0.0"), node("DIRECT", "NPM", "hono", "4.6.14")] });
  assert.deepEqual(deps, [{ system: "npm", name: "zod", version: "3.25.76" }, { system: "npm", name: "hono", version: "4.6.14" }]);
  assert.equal(directDeps({ error: "not found" }), null);
  const v = new Map([["npm:zod@3.25.76", ["GHSA-mrhx-c7xc-m3w5"]]]);
  assert.deepEqual(depSignal(deps ?? [], v), { ruleId: "code.dep-vuln", severity: "low", message: "A package this server depends on has known vulnerabilities in the version that installs today", evidence: "zod@3.25.76: GHSA-mrhx-c7xc-m3w5" });
  assert.equal(depSignal(deps ?? [], new Map()), null);
  assert.equal(depSignal(deps ?? [], new Map([["npm:hono@4.6.14", ["MAL-2026-1"]]]))?.severity, "high");
});
