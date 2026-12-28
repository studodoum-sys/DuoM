import { test } from "node:test";
import assert from "node:assert/strict";
import { choosePin, longerPin, pinnable, powerful, recentAt, releaseLists, tooNew } from "./pin-choice.ts";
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

test("a version is too new until it has been out as long as the rule asks", () => {
  assert.deepEqual([0, 1, 6.9, 7, 30].map((days) => tooNew(r("1.0.0", days).at, now)), [true, true, true, false, false]);
  assert.equal(tooNew(null, now), false, "an unknown date says nothing");
});

test("a pinned version that has just come out: use the exact date, including patches on older branches", async () => {
  let read = 0;
  const list = async () => (read++, [r("1.0.0", 30), r("1.1.0", 2), r("1.1.1", 1)]);
  const at = (version: string, newest: Release | null, l: () => Promise<Release[] | null> = list) => recentAt(version, newest, l, now);
  assert.equal(await at("1.0.0", r("1.0.0", 30)), null, "old enough");
  assert.equal(await at("1.1.1", r("1.1.1", 1)), r("1.1.1", 1).at);
  assert.equal(read, 0);
  assert.equal(await at("1.1.0", r("1.1.1", 1)), r("1.1.0", 2).at, "two releases in one week");
  assert.equal(await at("1.0.0", r("1.1.1", 1)), null);
  assert.equal(read, 2);
  assert.equal(await at("1.1.1", null), r("1.1.1", 1).at, "fallback when short metadata is missing");
  const patch = r("1.0.1", 1);
  const latest = r("3.0.0", 30, { latest: true });
  const lists = releaseLists([patch, latest, ...Array.from({ length: 61 }, (_, i) => r("2.0." + i, 30))], now);
  assert.equal(lists.candidates.length, 60);
  assert.ok(!lists.candidates.includes(patch));
  assert.equal(await at(patch.version, latest, async () => lists.recent), patch.at);
  assert.equal(await at("0.9.0", r("1.1.1", 1)), null, "not in the list");
  assert.equal(await at("1.1.0", r("1.1.1", 1), async () => null), null, "no list");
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
  const patched = [r("1.0.0", 60), r("1.0.1", 1), r("2.0.0", 20, { latest: true })];
  assert.equal(pick(patched, { "2.0.0": ["GHSA-1"] }), "1.0.0 older", "a day-old patch of an older line waits like any other");
  assert.equal(pick(patched, { "2.0.0": ["GHSA-1"], "1.0.0": ["GHSA-1"] }), "1.0.1 fix", "unless only it is free of the problem");
});

test("two weeks instead of one, but never for a version that gets past a known problem", () => {
  const longer = (all: Release[], bad: Record<string, string[]> = {}) => {
    const list = pinnable(all);
    const known = list.map((x) => bad[x.version] ?? []);
    const week = choosePin(list, known, now);
    const p = week && longerPin(list, known, week, now);
    return p && `${p.version} ${p.why} ${p.waits}`;
  };
  const all = [r("1.0.0", 60), r("1.1.0", 20), r("1.2.0", 9), r("1.3.0", 2, { latest: true })];
  assert.equal(longer(all), "1.1.0 wait 14");
  assert.equal(longer(all, { "1.3.0": ["MAL-1"] }), "1.1.0 older 14");
  assert.equal(longer(all, { "1.1.0": ["GHSA-1"], "1.0.0": ["GHSA-1"] }), null, "1.2.0 is the fix");
  assert.equal(longer([r("1.0.0", 60), r("1.1.0", 12), r("1.2.0", 9, { latest: true })], { "1.1.0": ["GHSA-1"] }), null, "someone on 1.1.0 goes up to the fix, not back");
  assert.equal(longer([r("1.0.0", 60), r("1.1.0", 9), r("1.2.0", 2, { latest: true })], { "1.1.0": ["GHSA-1"] }), null, "a fix two days old");
  assert.equal(longer([r("1.0.0", 60), r("1.1.0", 14, { latest: true })]), null, "nothing to wait for");
  assert.equal(longer([r("1.0.0", 9, { latest: true })]), null, "nothing has been out for two weeks");
});

test("code that starts programs or deletes files; opening a page in the browser is neither", () => {
  const code = (runs: string[], deletes: string[] = []) => powerful({ runs: runs.map((value) => ({ value, at: [] })), deletes: deletes.map((value) => ({ value, at: [] })) });
  assert.deepEqual([code([]), code(["open", "xdg-open"]), code(["git"]), code(["open", "*"]), code([], ["*"])], [false, false, true, true, true]);
});

test("the reason names the problem it is about, once when two databases list it", () => {
  const all = pinnable([r("1.0.0", 60), r("1.1.0", 30), r("1.1.1", 3), r("1.2.0", 1, { latest: true })]);
  const ids = (bad: Record<string, string[]>) => choosePin(all, all.map((x) => bad[x.version] ?? []), now)?.ids;
  assert.deepEqual(ids({ "1.1.0": ["GHSA-1", "PYSEC-1"], "1.0.0": ["GHSA-0"] }), ["GHSA-1"], "what the young release fixes");
  assert.deepEqual(ids({ "1.2.0": ["GHSA-2", "MAL-2"] }), ["MAL-2", "GHSA-2"], "what is wrong with the newest, malware first");
  assert.deepEqual(ids({ "1.1.0": ["PYSEC-1"] }), ["PYSEC-1"]);
  assert.equal(ids({}), undefined);
});
