import { test } from "node:test";
import assert from "node:assert/strict";
import { myServers } from "./my-servers.ts";

const server = (name: string, over: object = {}) => ({
  name, title: name, icon: null, type: "mcp", status: "active", listed: true, signalLevel: null,
  codeSignals: [], serverJson: { packages: [{ registryType: "npm", identifier: name, version: "1.4.0" }] }, ...over,
});
const vuln = (evidence: string, severity = "medium", message = "This version has known security vulnerabilities") => ({ ruleId: "code.known-vuln", severity, message, evidence });
const fix = (evidence: string) => ({ ruleId: "code.newer-release", severity: "info", message: "", evidence });
const mine = (names: string[], ...found: ReturnType<typeof server>[]) => myServers(names.map((name) => ({ name, version: null, sentKey: "" })), new Map(found.map((s) => [s.name, s])));
const pinned = (version: string, adv: string, it: ReturnType<typeof server>) => myServers([{ name: it.name, version, sentKey: `adv:${adv}|major:|seen:1.4.0|told:` }], new Map([[it.name, it]]))[0].problem;

test("a server whose version has a known vulnerability says which version to change to", () => {
  const [a] = mine(["a"], server("a", { codeSignals: [vuln("a@1.4.0: GHSA-1"), fix("since 2026-12-01: a@1.9.0")] }));
  assert.deepEqual(a.problem, { malware: false, severity: "medium", pkg: { type: "npm", id: "a" }, from: "1.4.0", known: 1, to: "1.9.0", change: "a@1.9.0" });
});

test("counts the known problems the change takes away, one with two names once", () => {
  const known = (evidence: string, advisoryIds?: string[]) => mine(["a"], server("a", { codeSignals: [{ ...vuln(evidence), advisoryIds }] }))[0].problem?.known;
  assert.equal(known("a@1.4.0: GHSA-1, GHSA-2, PYSEC-2026-1"), 2);
  assert.equal(known("a@1.4.0: GHSA-1, GHSA-2, GHSA-3, GHSA-4, GHSA-5 +2", ["1", "2", "3", "4", "5", "6", "7"].map((n) => `GHSA-${n}`)), 7);
});

test("PyPI writes a version with ==, and a server without a fixed version says so", () => {
  const py = { serverJson: { packages: [{ registryType: "pypi", identifier: "p", version: "0.5.1" }] } };
  const [a, b] = mine(["a", "b"], server("a", { ...py, codeSignals: [vuln("p@0.5.1: GHSA-1"), fix("p@0.6.0")] }), server("b", { codeSignals: [vuln("b@1.4.0: GHSA-1")] }));
  assert.equal(a.problem?.change, "p==0.6.0");
  assert.deepEqual([b.problem?.to, b.problem?.change], [null, null]);
});

test("a vulnerability of a version the registry no longer lists is no problem any more", () => {
  assert.equal(mine(["a"], server("a", { codeSignals: [vuln("a@1.3.0: GHSA-1")] }))[0].problem, null);
});

test("problems come first, malware before all, the rest as they were added", () => {
  const list = mine(["quiet", "low", "bad", "high", "last"],
    server("quiet"), server("low", { codeSignals: [vuln("low@1.4.0: GHSA-1", "low")] }),
    server("bad", { codeSignals: [vuln("bad@1.4.0: MAL-1", "high", "This version was reported as malware")] }),
    server("high", { codeSignals: [vuln("high@1.4.0: GHSA-1", "high")] }), server("last"));
  assert.deepEqual(list.map((s) => s.name), ["bad", "high", "low", "quiet", "last"]);
  assert.equal(list[0].problem?.malware, true);
});

test("a server with two packages shows the worse problem, malware before all", () => {
  const two = { serverJson: { packages: [{ registryType: "npm", identifier: "a", version: "1.0.0" }, { registryType: "pypi", identifier: "b", version: "2.0.0" }] } };
  const [s] = mine(["s"], server("s", { ...two, codeSignals: [vuln("a@1.0.0: GHSA-1", "low"), vuln("b@2.0.0: MAL-1", "high", "This version was reported as malware")] }));
  assert.deepEqual([s.problem?.malware, s.problem?.from], [true, "2.0.0"]);
  const [h] = mine(["h"], server("h", { ...two, codeSignals: [vuln("a@1.0.0: GHSA-1", "low"), vuln("b@2.0.0: GHSA-2", "high")] }));
  assert.equal(h.problem?.from, "2.0.0");
});

test("a server that left the list or has no package is not said to be checked", () => {
  const list = mine(["io.github.x/gone-mcp", "off", "remote", "ok"], server("off", { listed: false }), server("remote", { serverJson: { remotes: [] } }), server("ok"));
  assert.deepEqual(list.map((s) => [s.title, s.checked]), [["ok", true], ["gone-mcp", false], ["off", false], ["remote", false]]);
});

test("a server nobody checks any more comes last", () => {
  assert.deepEqual(mine(["gone", "a", "b"], server("a"), server("b")).map((s) => s.name), ["a", "b", "gone"]);
});

test("a version pinned in the person's config is judged by itself, not by the one in the registry", () => {
  const bad = server("a", { codeSignals: [vuln("a@1.4.0: GHSA-1"), fix("a@1.9.0")] });
  assert.equal(pinned("1.9.0", "", bad), null);
  assert.deepEqual(pinned("1.2.0", "GHSA-2", server("a")), { malware: false, severity: "high", pkg: { type: "npm", id: "a" }, from: "1.2.0", known: 1, to: "1.4.0", change: "a@1.4.0" });
  assert.equal(pinned("1.2.0", "GHSA-1", bad)?.to, "1.9.0");
  assert.equal(pinned("2.0.0", "MAL-1", server("a"))?.malware, true);
  assert.equal(pinned("2.0.0", "GHSA-3", server("a"))?.to, null); // the registry's version is older
  // the worse problem of another package says nothing about this one
  const two = server("a", { serverJson: { packages: [{ registryType: "npm", identifier: "a", version: "1.4.0" }, { registryType: "pypi", identifier: "b", version: "2.0.0" }] }, codeSignals: [vuln("b@2.0.0: GHSA-9", "high"), fix("b@3.0.0")] });
  assert.equal(pinned("1.2.0", "GHSA-2", two)?.change, "a@1.4.0");
});

test("names are short, as on the check page", () => {
  assert.deepEqual(mine(["a", "b"], server("a", { title: "Playwright MCP" }), server("b", { title: "GitHub MCP Server" })).map((s) => s.title), ["Playwright", "GitHub"]);
});
