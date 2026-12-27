import { test } from "node:test";
import assert from "node:assert/strict";
import { changes, distinct, installedPackage, shortTitle, watchFrom, watchKey, watchSubject } from "./watch.ts";

test("key lists advisory ids and the newer major", () => {
  assert.equal(watchKey([{ ruleId: "code.known-vuln", evidence: "a@1.0.0: GHSA-2, GHSA-1" }], "1.0.0", "3.1.0"), "adv:GHSA-1,GHSA-2|major:3");
  assert.equal(watchKey([{ ruleId: "code.known-vuln", evidence: "a@1.0.0: GHSA-1, GHSA-2 +4" }], "1.0.0", null), "adv:GHSA-1,GHSA-2|major:");
  assert.equal(watchKey(null, "1.0.0", "1.4.0"), "adv:|major:");
  assert.equal(watchKey(null, "1.0.0", null, "adv:|major:2"), "adv:|major:2"); // failed lookup keeps the old major
});

test("only new advisories and a higher major fire", () => {
  assert.deepEqual(changes("adv:GHSA-1|major:", "adv:GHSA-1,GHSA-2|major:"), { advisories: ["GHSA-2"], major: null });
  assert.deepEqual(changes("adv:GHSA-1|major:2", "adv:|major:2"), { advisories: [], major: null });
  assert.deepEqual(changes("adv:|major:2", "adv:|major:3"), { advisories: [], major: 3 });
  assert.deepEqual(changes("adv:|major:", "adv:|major:2"), { advisories: [], major: 2 });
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
  const t = { subject: "Changes in {title} and {more} more", subjectAdvisory: "New security problem in {title}", subjectMajor: "{title}: version {major} is out" };
  const adv = { title: "A\nB", advisories: ["GHSA-1"], major: 3 }, big = { title: "x".repeat(80), advisories: [], major: 2 };
  assert.equal(watchSubject(t, [adv]), "New security problem in A B");
  assert.equal(watchSubject(t, [big]), `${"x".repeat(59)}…: version 2 is out`);
  assert.equal(watchSubject(t, [adv, big, big]), "Changes in A B and 2 more");
});

test("the sign-in page knows which servers someone was about to watch", () => {
  assert.deepEqual(watchFrom("/servers/io.github.microsoft/playwright-mcp?watch=1"), ["io.github.microsoft/playwright-mcp"]);
  assert.deepEqual(watchFrom("/check?watch=a%2Fb%2Cc%2Fd"), ["a/b", "c/d"]);
  assert.deepEqual(watchFrom("/fixed?watch=io.a%2Fgit"), ["io.a/git"]);
  for (const other of ["/", "/servers/a/b", "/servers/a/b?watch=2", "/check", "/check?watch=", "/account?watch=1"]) assert.deepEqual(watchFrom(other), [], other);
});

test("a long title is cut, and line breaks in it are gone", () => {
  assert.equal(shortTitle("Play\n  wright"), "Play wright");
  assert.equal(shortTitle("x".repeat(60)), "x".repeat(60));
  assert.equal(shortTitle("x".repeat(61)), `${"x".repeat(59)}…`);
});
