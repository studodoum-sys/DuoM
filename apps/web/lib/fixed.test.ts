import assert from "node:assert/strict";
import { test } from "node:test";
import { type FixedFile, fixedRows, hasFix, record } from "./fixed.ts";
import type { MakerAdvisory } from "./maker-advisories.ts";

const now = Date.parse("2026-12-27T12:00:00Z");
const ago = (days: number) => new Date(now - days * 86_400_000).toISOString();
const adv = (over: Partial<MakerAdvisory> = {}): MakerAdvisory => ({ id: "GHSA-wmqp-mjqx-wrvr", cve: null, repo: "a/git", key: "pypi:mcp-server-git", severity: "high", published: ago(2), range: "<= 2026.12.18", fixed: "2026.12.25", ...over });
const GIT = "GHSA-wmqp-mjqx-wrvr";
const read = new Set(["a/git"]);
const first = () => record([], { found: [adv()], osv: new Map([[GIT, null]]), read, now: now - 86_400_000 });

test("remembers the day DuoM knew and the day OSV had it", () => {
  const [a] = first();
  assert.deepEqual([a.seen, a.osv], [ago(1), null]);
  // The next day, unchanged: both stay.
  assert.deepEqual(record([a], { found: [adv()], osv: new Map([[GIT, null]]), read, now }), [a]);
  // OSV has it now, with the day it was added there; that day stays.
  const [b] = record([a], { found: [adv()], osv: new Map([[GIT, ago(0.5)]]), read, now });
  assert.deepEqual([b.seen, b.osv], [ago(1), ago(0.5)]);
  assert.equal(record([b], { found: [adv()], osv: new Map([[GIT, ago(0)]]), read, now })[0].osv, ago(0.5));
});

test("no answer from OSV is not the same as not on OSV", () => {
  const [n] = record([], { found: [adv()], osv: new Map(), read, now: now - 86_400_000 });
  assert.deepEqual([n.seen, n.osv], [ago(1), undefined]);
  // It answers in the next run: the day DuoM first saw it stays.
  assert.deepEqual(record([n], { found: [adv()], osv: new Map([[GIT, null]]), read, now }).map((x) => [x.seen, x.osv]), [[ago(1), null]]);
  // On OSV, but without the day: the day comes when OSV has it.
  const [m] = record([n], { found: [adv()], osv: new Map([[GIT, ""]]), read, now });
  assert.equal(m.osv, "");
  assert.equal(record([m], { found: [adv()], osv: new Map([[GIT, ago(3)]]), read, now })[0].osv, ago(3));
  const [a] = first();
  assert.deepEqual(record([a], { found: [adv()], osv: new Map(), read, now }), [a]);
});

test("one advisory with a fix for each line of versions needs all of them", () => {
  const two = [adv({ range: ">= 2.0.0, < 2.0.3", fixed: "2.0.3" }), adv({ range: "< 1.9.9", fixed: "1.9.9" })];
  for (const found of [two, [...two].reverse()]) {
    const [a, more] = record([], { found, osv: new Map([[GIT, null]]), read, now });
    assert.equal(more, undefined);
    assert.deepEqual([hasFix("2.0.2", a.fixed), hasFix("2.0.3", a.fixed)], [false, true]);
  }
  assert.equal(hasFix("9.0.0", record([], { found: [adv({ fixed: null }), adv()], osv: new Map([[GIT, null]]), read, now })[0].fixed), false);
});

test("one its maker took back goes, one whose repository was not read stays, an old one goes", () => {
  const list = first();
  assert.equal(record(list, { found: [], osv: new Map(), read, now }).length, 0);
  assert.equal(record(list, { found: [], osv: new Map(), read: new Set(), now }).length, 1);
  assert.equal(record(list, { found: [adv()], osv: new Map(), read: new Set(), now: now + 100 * 86_400_000 }).length, 0);
});

test("a version is a fix only when it is not below what the maker names", () => {
  assert.equal(hasFix("2026.12.25", "2026.12.25"), true);
  assert.equal(hasFix("0.22.0", ">= 0.21.1"), true);
  assert.equal(hasFix("2.0.0", "1.4.2, 2.0.1"), false);
  assert.equal(hasFix("1.0.0", "1.0.1"), false);
  assert.equal(hasFix("1.0.0", null), false);
  assert.equal(hasFix("1.0.0", "main branch"), false);
  assert.equal(hasFix("1.1.0", "> 1.1.0"), false);
  assert.equal(hasFix("1.1.1", "> 1.1.0"), true);
  assert.equal(hasFix("1.0.0", "< 2.0.0"), false);
  assert.equal(hasFix("1.1.0-rc.1", "1.1.0"), false);
  assert.equal(hasFix("2.0.0", "~1.1.0"), false);
});

test("only one that OSV said it lacks is called missing there", () => {
  const row = (osv: string | null | undefined) => fixedRows({ at: ago(0), failed: 0, list: [{ ...first()[0], osv }], to: { "pypi:mcp-server-git": "2026.12.25" }, names: { "pypi:mcp-server-git": "io.a/git" } }, new Map([["io.a/git", 5]]), now).week[0].notInOsv;
  assert.deepEqual([null, undefined, "", ago(1)].map(row), [true, false, false, false]);
});

test("one row a package, the most popular first, with what is worst and what is newest", () => {
  const file: FixedFile = {
    at: ago(0),
    failed: 0,
    list: record([], {
      osv: new Map(["GHSA-wmqp-mjqx-wrvr", "GHSA-aaaa-aaaa-aaaa", "GHSA-bbbb-bbbb-bbbb", "GHSA-cccc-cccc-cccc", "GHSA-dddd-dddd-dddd"].map((id) => [id, null])),
      found: [
        adv(),
        adv({ id: "GHSA-aaaa-aaaa-aaaa", severity: "critical", published: ago(3), fixed: "2026.12.20" }),
        adv({ id: "GHSA-bbbb-bbbb-bbbb", repo: "b/x", key: "npm:x", severity: "low", published: ago(20), fixed: "1.1.0" }),
        adv({ id: "GHSA-cccc-cccc-cccc", repo: "c/y", key: "npm:y", fixed: "9.0.0" }), // no release has it yet
        adv({ id: "GHSA-dddd-dddd-dddd", repo: "d/z", key: "npm:z" }), // not a listed server any more
      ],
      read: new Set(), now,
    }),
    to: { "pypi:mcp-server-git": "2026.12.25", "npm:x": "1.1.0", "npm:y": "8.0.0", "npm:z": "2026.12.25" },
    names: { "pypi:mcp-server-git": "io.a/git", "npm:x": "io.b/x", "npm:y": "io.c/y", "npm:z": "io.d/z" },
  };
  const { week, before } = fixedRows(file, new Map([["io.a/git", 5], ["io.b/x", 9], ["io.c/y", 7]]), now);
  assert.deepEqual(week, [{ key: "pypi:mcp-server-git", name: "io.a/git", pkg: "mcp-server-git", to: "2026.12.25", severity: "high", n: 2, at: ago(2), url: "https://github.com/a/git/security/advisories", notInOsv: true }]);
  assert.deepEqual(before.map((r) => [r.name, r.severity, r.url]), [["io.b/x", "low", "https://github.com/b/x/security/advisories/GHSA-bbbb-bbbb-bbbb"]]);
});
