import assert from "node:assert/strict";
import { test } from "node:test";
import { type FixedFile, fixedRows, hasFix, record } from "./fixed.ts";
import type { MakerAdvisory } from "./maker-advisories.ts";

const now = Date.parse("2026-12-27T12:00:00Z");
const ago = (days: number) => new Date(now - days * 86_400_000).toISOString();
const adv = (over: Partial<MakerAdvisory> = {}): MakerAdvisory => ({ id: "GHSA-wmqp-mjqx-wrvr", cve: null, repo: "a/git", key: "pypi:mcp-server-git", severity: "high", published: ago(2), range: "<= 2026.12.18", fixed: "2026.12.25", ...over });
const first = (over: Partial<Parameters<typeof record>[1]> = {}) => record([], { missing: [adv()], inOsv: [], read: new Set(["a/git"]), now: now - 86_400_000, ...over });

test("remembers the day DuoM knew and the day OSV had it", () => {
  const [a] = first();
  assert.deepEqual([a.seen, a.osv], [ago(1), null]);
  // The next day, unchanged: both stay.
  assert.deepEqual(record([a], { missing: [adv()], inOsv: [], read: new Set(["a/git"]), now }), [a]);
  // OSV has it now: only the first day that was seen counts.
  const [b] = record([a], { missing: [], inOsv: [adv()], read: new Set(["a/git"]), now });
  assert.deepEqual([b.seen, b.osv], [ago(1), ago(0)]);
  assert.equal(record([b], { missing: [], inOsv: [adv()], read: new Set(["a/git"]), now: now + 86_400_000 })[0].osv, ago(0));
});

test("one its maker took back goes, one whose repository was not read stays, an old one goes", () => {
  const list = first();
  assert.equal(record(list, { missing: [], inOsv: [], read: new Set(["a/git"]), now }).length, 0);
  assert.equal(record(list, { missing: [], inOsv: [], read: new Set(), now }).length, 1);
  assert.equal(record(list, { missing: [adv()], inOsv: [], read: new Set(), now: now + 100 * 86_400_000 }).length, 0);
});

test("a version is a fix only when it is not below what the maker names", () => {
  assert.equal(hasFix("2026.12.25", "2026.12.25"), true);
  assert.equal(hasFix("0.22.0", ">= 0.21.1"), true);
  assert.equal(hasFix("2.0.0", "1.4.2, 2.0.1"), false);
  assert.equal(hasFix("1.0.0", "1.0.1"), false);
  assert.equal(hasFix("1.0.0", null), false);
  assert.equal(hasFix("1.0.0", "main branch"), false);
});

test("one row a package, the most popular first, with what is worst and what is newest", () => {
  const file: FixedFile = {
    at: ago(0),
    list: record([], {
      missing: [
        adv(),
        adv({ id: "GHSA-aaaa-aaaa-aaaa", severity: "critical", published: ago(3), fixed: "2026.12.20" }),
        adv({ id: "GHSA-bbbb-bbbb-bbbb", repo: "b/x", key: "npm:x", severity: "low", published: ago(20), fixed: "1.1.0" }),
        adv({ id: "GHSA-cccc-cccc-cccc", repo: "c/y", key: "npm:y", fixed: "9.0.0" }), // no release has it yet
        adv({ id: "GHSA-dddd-dddd-dddd", repo: "d/z", key: "npm:z" }), // not a listed server any more
      ],
      inOsv: [], read: new Set(), now,
    }),
    to: { "pypi:mcp-server-git": "2026.12.25", "npm:x": "1.1.0", "npm:y": "8.0.0", "npm:z": "2026.12.25" },
    names: { "pypi:mcp-server-git": "io.a/git", "npm:x": "io.b/x", "npm:y": "io.c/y", "npm:z": "io.d/z" },
  };
  const { week, before } = fixedRows(file, new Map([["io.a/git", 5], ["io.b/x", 9], ["io.c/y", 7]]), now);
  assert.deepEqual(week, [{ key: "pypi:mcp-server-git", name: "io.a/git", pkg: "mcp-server-git", to: "2026.12.25", severity: "high", n: 2, at: ago(2), url: "https://github.com/a/git/security/advisories", inOsv: false }]);
  assert.deepEqual(before.map((r) => [r.name, r.severity, r.url]), [["io.b/x", "low", "https://github.com/b/x/security/advisories/GHSA-bbbb-bbbb-bbbb"]]);
});
