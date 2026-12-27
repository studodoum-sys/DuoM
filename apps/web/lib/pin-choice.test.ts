import { test } from "node:test";
import assert from "node:assert/strict";
import { choosePin, pinnable } from "./pin-choice.ts";
import type { Release } from "./release-signs.ts";

const now = Date.parse("2026-12-24");
const r = (version: string, days: number, more: Partial<Release> = {}): Release => ({ version, at: now - days * 86_400_000, ...more });
const pick = (all: Release[], bad: Record<string, string[]> = {}) => {
  const list = pinnable(all);
  const p = choosePin(list, list.map((x) => bad[x.version] ?? []), now);
  return p && `${p.version} ${p.why}`;
};

test("the newest release that has been out for a week", () => {
  assert.equal(pick([r("1.0.0", 30), r("1.1.0", 9, { latest: true })]), "1.1.0 newest");
  assert.equal(pick([r("1.0.0", 30), r("1.1.0", 9), r("1.2.0", 6.9, { latest: true })]), "1.1.0 wait");
  assert.equal(pick([r("0.9.0", 40), r("0.10.0", 20, { latest: true })]), "0.10.0 newest", "compared as numbers");
  assert.equal(pick([r("1.0.0", 2, { latest: true })]), null, "nothing has been out that long");
});

test("not a test version, one its maker withdrew, or one that does not run by default", () => {
  assert.equal(pick([r("1.0.0", 30, { latest: true }), r("2.0.0", 20), r("1.1.0-beta.1", 15)]), "1.0.0 newest");
  assert.equal(pick([r("1.0.0", 30), r("1.1.0", 15, { latest: true, withdrawn: true })]), "1.0.0 newest");
  assert.equal(pick([r("1.0.0", 30), r("1.0.1", 1), r("2.0.0", 20, { latest: true })]), "2.0.0 newest", "a repair of an old line is not newer");
  assert.equal(pick([r("0.1.0-beta.1", 30), r("0.1.0-beta.2", 9, { latest: true })]), "0.1.0-beta.2 newest", "a package with test versions only");
});

test("a version with a known problem is never recommended; a young release only when it is the fix", () => {
  const all = [r("1.0.0", 60), r("1.1.0", 30), r("1.1.1", 3), r("1.2.0", 1, { latest: true })];
  assert.equal(pick(all, { "1.1.0": ["GHSA-1"] }), "1.1.1 fix");
  assert.equal(pick(all, { "1.1.0": ["GHSA-1"], "1.1.1": ["GHSA-1"], "1.2.0": ["MAL-1"] }), "1.0.0 older");
  assert.equal(pick(all, Object.fromEntries(all.map((x) => [x.version, ["MAL-1"]]))), null);
  assert.equal(pick(all, { "1.2.0": ["MAL-1"] }), "1.1.0 older", "a reported newest release is not only too young");
  assert.equal(pick(all, { "1.1.1": ["GHSA-1"] }), "1.1.0 wait");
});
