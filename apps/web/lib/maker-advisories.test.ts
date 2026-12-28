import assert from "node:assert/strict";
import { test } from "node:test";
import { affecting, inRange, makerOnly, outcome, readAdvisories } from "./maker-advisories.ts";

test("a version is in the range its maker wrote", () => {
  assert.equal(inRange("0.7.8", "< 0.32.4", "0.32.4"), true);
  assert.equal(inRange("0.32.4", "< 0.32.4", "0.32.4"), false);
  assert.equal(inRange("1.7.1", ">= 1.6.2, < 4.2.0", "4.2.0"), true);
  assert.equal(inRange("1.6.1", ">= 1.6.2, < 4.2.0", "4.2.0"), false);
  assert.equal(inRange("4.5.1", "<= 4.5.1", "4.5.2"), true);
  assert.equal(inRange("0.3.1", "0.3.1", undefined), true);
  assert.equal(inRange("0.3.1", ">=0.3", "0.4.0"), true);
});

// A wrong "vulnerable" is worse than a missed one: whatever is unclear accuses nobody.
test("an unreadable or contradicted range matches nothing", () => {
  for (const r of ["", "Now", "all versions", "< current latest release", "< 2.0.0 || > 3.0.0", "1.x", ">= 1.0.0, soon"]) assert.equal(inRange("1.2.3", r, undefined), false, r);
  assert.equal(inRange("1.3.0", ">= 0.1.0", "1.2.0"), false); // the maker names 1.2.0 as the fix
  assert.equal(inRange("1.2.0-rc.1", "< 1.2.0", "1.2.0"), false); // a test version of the fix itself
  // openosint: ">= 2.25.0" in August, no fix named, and 18 releases since. Nobody knows which of them it still means.
  assert.equal(inRange("2.43.3", ">= 2.25.0", null), false);
});

const raw = (over: object = {}) => ({
  ghsa_id: "GHSA-6pw3-8hwr-wjh5", cve_id: null, severity: "critical", published_at: "2026-09-01T00:00:00Z", withdrawn_at: null,
  vulnerabilities: [{ package: { ecosystem: "pip", name: "unifi_network.mcp" }, vulnerable_version_range: "< 0.32.4", patched_versions: "0.32.4" }], ...over,
});
const own = new Set(["pypi:unifi-network-mcp"]);

test("only the repository's own packages, npm and PyPI, are taken from its advisories", () => {
  const [a] = readAdvisories([raw()], "sirkirby/unifi-mcp", own);
  assert.deepEqual([a.id, a.key, a.severity, a.repo], ["GHSA-6pw3-8hwr-wjh5", "pypi:unifi-network-mcp", "critical", "sirkirby/unifi-mcp"]);
  const pkg = (ecosystem: string, name: string) => readAdvisories([raw({ vulnerabilities: [{ package: { ecosystem, name }, vulnerable_version_range: "< 9.0.0" }] })], "a/b", own).length;
  assert.equal(pkg("pip", "requests"), 0); // someone else's package
  assert.equal(pkg("npm", "unifi-network-mcp"), 0); // the same name in another registry
  assert.equal(pkg("other", "unifi-network-mcp"), 0);
});

test("withdrawn and odd advisories are left out, the others stay", () => {
  assert.equal(readAdvisories([raw({ withdrawn_at: "2026-10-01T00:00:00Z" }), { nonsense: 1 }, raw({ vulnerabilities: null }), raw({ ghsa_id: "../x" }), raw()], "a/b", own).length, 1);
});

// GitHub answers 403 both for "too many questions" and for a repository it has blocked; only the first may end the run.
test("a blocked repository does not end the run, GitHub's limit does", () => {
  const r = (status: number, headers: Record<string, string> = {}) => outcome(new Response(null, { status, headers: { "x-ratelimit-remaining": "900", ...headers } }));
  assert.equal(r(200), "ok");
  assert.equal(r(403), "closed");
  assert.equal(r(404), "closed");
  assert.equal(r(451), "closed");
  assert.equal(r(500), "failed");
  assert.equal(outcome(null), "failed");
  assert.equal(r(429), "limit");
  assert.equal(r(403, { "retry-after": "60" }), "limit");
  assert.equal(r(403, { "x-ratelimit-remaining": "0" }), "limit");
});

test("finds what affects one exact version, each advisory once", () => {
  const list = [...readAdvisories([raw(), raw()], "a/b", own), ...readAdvisories([raw({ ghsa_id: "GHSA-9897-5v79-gfvc", vulnerabilities: [{ package: { ecosystem: "pip", name: "unifi-network-mcp" }, vulnerable_version_range: "< 0.5.0" }] })], "a/b", own)];
  assert.deepEqual(affecting(list, "pypi:unifi-network-mcp", "0.7.8"), ["GHSA-6pw3-8hwr-wjh5"]);
  assert.deepEqual(affecting(list, "pypi:unifi-network-mcp", "0.40.0"), []);
  assert.deepEqual(affecting(list, "npm:unifi-network-mcp", "0.7.8"), []);
});

// Leaving one out because OSV was slow would read as "the others are on OSV".
test("an advisory on DuoM's list is only its maker's until OSV answers that it has it", async () => {
  const id = (c: string) => `GHSA-${c.repeat(4)}-${c.repeat(4)}-${c.repeat(4)}`;
  const list = ["a", "b", "c", "d"].map((c) => ({ id: id(c), cve: null, repo: "a/b", key: "npm:srv", severity: null, published: "2026-12-25", range: "< 2.0.0", fixed: "2.0.0" }));
  const real = globalThis.fetch;
  const asked: string[] = [];
  globalThis.fetch = async (url) => {
    const last = String(url).split("/").pop() ?? "";
    asked.push(last);
    if (last === id("d")) throw new TypeError("fetch failed");
    return new Response("{}", { status: { [id("a")]: 404, [id("b")]: 200 }[last] ?? 503 });
  };
  try {
    assert.deepEqual(await makerOnly([id("a"), id("b"), id("c"), id("d"), id("e"), id("a")], list), new Map(["a", "c", "d"].map((c) => [id(c), "2026-12-25"])));
    assert.deepEqual(asked.sort(), ["a", "b", "c", "d"].map(id), "each once, and none that is not on the list");
  } finally {
    globalThis.fetch = real;
  }
});
