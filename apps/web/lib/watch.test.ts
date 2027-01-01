import { test } from "node:test";
import assert from "node:assert/strict";
import { advisoryIds, changes, distinct, installedPackage, keyOf, parsePick, parts, pinnedVersion, quietDue, shortTitle, watchFrom, watchKey, watchSubject } from "./watch.ts";

test("key lists advisory ids and the newer major", () => {
  assert.deepEqual(advisoryIds([{ ruleId: "code.known-vuln", evidence: "a@1.0.0: GHSA-1, GHSA-2 +4" }, { ruleId: "code.eval", evidence: "x: y" }]), ["GHSA-1", "GHSA-2"]);
  assert.equal(watchKey(["GHSA-2", "GHSA-1"], "1.0.0", "3.1.0"), "adv:GHSA-1,GHSA-2|major:3|seen:3.1.0|told:");
  assert.equal(watchKey([], "1.0.0", "1.4.0", "adv:|major:|seen:1.2.0|told:1.2.0"), "adv:|major:|seen:1.2.0|told:"); // only an email moves seen
  assert.equal(watchKey(null, "1.0.0", null, "adv:GHSA-1|major:2"), "adv:GHSA-1|major:2|seen:|told:"); // failed lookups keep what was known
});

test("a key from before releases were compared still reads, and a new one reads back", () => {
  assert.deepEqual(parts("adv:GHSA-1|major:2"), { adv: ["GHSA-1"], major: 2, seen: "", told: "" });
  assert.deepEqual(parts(keyOf({ adv: ["A", "B"], major: 0, seen: "1.5.0-rc.1", told: "1.5.0-rc.1" })), { adv: ["A", "B"], major: 0, seen: "1.5.0-rc.1", told: "1.5.0-rc.1" });
});

test("a pinned version counts only for the package that is watched", () => {
  assert.deepEqual(parsePick("io.github.x/y"), { name: "io.github.x/y" });
  assert.deepEqual(parsePick("io.github.x/y@"), { name: "io.github.x/y", pin: null });
  assert.deepEqual(parsePick("io.github.x/y@npm:@x/y@1.2.3"), { name: "io.github.x/y", pin: { key: "npm:@x/y", version: "1.2.3" } });
  assert.deepEqual(parsePick("x/y@npm:y@1|2"), { name: "x/y", pin: null });
  assert.equal(parsePick("@x/y@1.2.3"), null);
  assert.equal(pinnedVersion({ key: "pypi:mcp-server-x", version: "1.0.0" }, { type: "pypi", id: "MCP_server.x" }), "1.0.0");
  assert.equal(pinnedVersion({ key: "pypi:y", version: "1.0.0" }, { type: "npm", id: "y" }), null);
  assert.equal(pinnedVersion({ key: "npm:a_b", version: "1.0.0" }, { type: "npm", id: "a-b" }), null, "two packages on npm");
  assert.equal(pinnedVersion({ key: "npm:@a/b", version: "1.0.0" }, { type: "npm", id: "@a/b" }), "1.0.0");
  assert.equal(pinnedVersion(undefined, { type: "npm", id: "y" }), null);
});

test("only new advisories and a higher major fire", () => {
  assert.deepEqual(changes("adv:GHSA-1|major:", "adv:GHSA-1,GHSA-2|major:"), { advisories: ["GHSA-2"], major: null });
  assert.deepEqual(changes("adv:GHSA-1|major:2", "adv:|major:2"), { advisories: [], major: null });
  assert.deepEqual(changes("adv:|major:2", "adv:|major:3"), { advisories: [], major: 3 });
  assert.deepEqual(changes("adv:|major:", "adv:|major:2"), { advisories: [], major: 2 });
});

test("the nothing-new email waits 30 days after the last sign of life", () => {
  const now = Date.parse("2027-02-10T00:00:00Z"), ago = (d: number) => new Date(now - d * 864e5);
  assert.equal(quietDue([{ createdAt: ago(31), sentAt: null }], null, now), true);
  assert.equal(quietDue([{ createdAt: ago(29), sentAt: null }], null, now), false);
  assert.equal(quietDue([{ createdAt: ago(90), sentAt: null }, { createdAt: ago(90), sentAt: ago(5) }], null, now), false, "an alert about one server counts for all");
  assert.equal(quietDue([{ createdAt: ago(90), sentAt: null }, { createdAt: ago(3), sentAt: null }], null, now), false, "just added another one");
  assert.equal(quietDue([{ createdAt: ago(90), sentAt: null }], ago(29), now), false);
  assert.equal(quietDue([{ createdAt: ago(90), sentAt: null }], ago(30), now), true);
});

test("no nothing-new email before the day the privacy policy names", () => {
  const rows = [{ createdAt: new Date("2026-12-23T00:00:00Z"), sentAt: null }];
  assert.equal(quietDue(rows, null, Date.parse("2027-01-24T14:59:59Z")), false);
  assert.equal(quietDue(rows, null, Date.parse("2027-01-24T15:00:00Z")), true);
});

test("a second id of a known vulnerability is not news", () => {
  const aliases = new Map([["GHSA-1", ["CVE-1"]], ["PYSEC-1", ["CVE-1"]], ["PYSEC-2", ["GHSA-2"]]]);
  assert.deepEqual(distinct(["PYSEC-1"], ["GHSA-1"], aliases), []);
  assert.deepEqual(distinct(["GHSA-2", "PYSEC-2"], ["GHSA-1"], aliases), ["GHSA-2"]);
  assert.deepEqual(distinct(["GHSA-3"], [], new Map()), ["GHSA-3"]); // OSV did not answer: still told
});

test("the installed package is the first npm or PyPI one with a version", () => {
  assert.deepEqual(installedPackage({ packages: [{ registryType: "oci", identifier: "x", version: "1" }, { registryType: "pypi", identifier: "p", version: "0.5.1" }] }), { type: "pypi", id: "p", version: "0.5.1" });
  assert.equal(installedPackage({ packages: [] }), null);
});

test("the subject names the server and what happened", () => {
  const t = { subject: "Changes in {title} and {more} more", subjectAdvisory: "New security problem in {title}", subjectMajor: "{title}: version {major} is out", subjectNews: "{title} {v} does something new" };
  const adv = { title: "A\nB", advisories: ["GHSA-1"], major: 3 }, big = { title: "x".repeat(80), advisories: [], major: 2 };
  assert.equal(watchSubject(t, [adv]), "New security problem in A B");
  assert.equal(watchSubject(t, [big]), `${"x".repeat(59)}…: version 2 is out`);
  assert.equal(watchSubject(t, [adv, big, big]), "Changes in A B and 2 more");
  assert.equal(watchSubject(t, [{ title: "A", advisories: [], major: null, news: { to: "2.1.0" } }]), "A 2.1.0 does something new");
});

test("the sign-in page knows which servers someone was about to watch", () => {
  assert.deepEqual(watchFrom("/servers/io.github.microsoft/playwright-mcp?watch=1"), ["io.github.microsoft/playwright-mcp"]);
  assert.deepEqual(watchFrom("/check?watch=a%2Fb%2Cc%2Fd"), ["a/b", "c/d"]);
  assert.deepEqual(watchFrom("/fixed?watch=io.a%2Fgit"), ["io.a/git"]);
  assert.deepEqual(watchFrom("/check?watch=a%2Fb%40npm%3A%40x%2Fy%401.2.3%2Cc%2Fd%40"), ["a/b", "c/d"]); // a pinned version, and a config that pins none
  for (const other of ["/", "/servers/a/b", "/servers/a/b?watch=2", "/check", "/check?watch=", "/account?watch=1"]) assert.deepEqual(watchFrom(other), [], other);
});

test("a long title is cut, and line breaks in it are gone", () => {
  assert.equal(shortTitle("Play\n  wright"), "Play wright");
  assert.equal(shortTitle("x".repeat(60)), "x".repeat(60));
  assert.equal(shortTitle("x".repeat(61)), `${"x".repeat(59)}…`);
});
