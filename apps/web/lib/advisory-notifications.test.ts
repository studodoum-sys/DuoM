import { test } from "node:test";
import assert from "node:assert/strict";
import { vulnSignals } from "./code-scan.ts";
import { lateFixes, toldEntry, untold } from "./maker.ts";
import { advisoryIds, changes, watchKey } from "./watch.ts";

test("both kinds of alert see changes past the five displayed IDs, including a rescan of legacy data", async () => {
  const first = ["A", "B", "C", "D", "E"];
  const scan = (last: string) => vulnSignals(
    [{ i: 0, q: { package: { name: "demo", ecosystem: "npm" }, version: "1.0.0" } }],
    [[...first, last]], ["high"], new Map([[0, { version: "1.0.1", since: 1700000000000 }]]), [0],
  );
  const before = scan("F");
  const after = scan("G");
  assert.equal(before[0].evidence, "demo@1.0.0: A, B, C, D, E +1");
  assert.equal(before[0].evidence, after[0].evidence);
  const legacy = before.map(({ ruleId, evidence }) => ({ ruleId, evidence }));
  assert.deepEqual(lateFixes(legacy)[0].ids, first);
  const key = (signals: typeof legacy) => watchKey(advisoryIds(signals), "1.0.0", null);
  assert.deepEqual(changes(key(legacy), key(before)).advisories, ["F"]);
  assert.deepEqual(changes(key(before), key(after)).advisories, ["G"]);
  const fix = { name: "test/demo", ...lateFixes(after)[0] };
  const told = lateFixes(before)[0].ids.map((id) => toldEntry(fix, id));
  assert.deepEqual(await untold(fix, told, async () => new Map()), ["G"]);
  assert.equal(await untold(fix, [...told, toldEntry(fix, "G")], async () => new Map()), null);
});
