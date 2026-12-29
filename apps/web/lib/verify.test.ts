import assert from "node:assert/strict";
import { test } from "node:test";
import { npmProof, pypiProof, type Proof, sameRepo, verify } from "./verify.ts";

const b64 = (x: unknown) => Buffer.from(JSON.stringify(x)).toString("base64");
const sha512 = "ab".repeat(64);
const integrity = `sha512-${Buffer.from(sha512, "hex").toString("base64")}`;
const slsa = (digest: string) => ({
  attestations: [
    { predicateType: "https://github.com/npm/attestation/tree/main/specs/publish/v0.1", bundle: { dsseEnvelope: { payload: b64({}) } } },
    { predicateType: "https://slsa.dev/provenance/v1", bundle: {
      dsseEnvelope: { payload: b64({ subject: [{ digest: { sha512: digest } }], predicate: { buildDefinition: { externalParameters: { workflow: { repository: "https://github.com/acme/mcp" } } } } }) },
      verificationMaterial: { tlogEntries: [{ integratedTime: "1797354220" }] },
    } },
  ],
});

test("a signature counts only for the file the registry gives out", () => {
  assert.deepEqual(npmProof(integrity, slsa(sha512)), { repo: "https://github.com/acme/mcp", at: 1797354220000 });
  assert.equal(npmProof(integrity, slsa("cd".repeat(64))), null);
  assert.equal(npmProof(integrity, { attestations: [] }), null);
  assert.equal(npmProof(integrity, "nonsense"), null);
});

test("the same for PyPI", () => {
  const bundle = (sha256: string) => ({ attestation_bundles: [{ publisher: { kind: "GitHub", repository: "acme/mcp" }, attestations: [{ envelope: { statement: b64({ subject: [{ digest: { sha256 } }] }) }, verification_material: { transparency_entries: [{ integratedTime: "1798242397" }] } }] }] });
  assert.deepEqual(pypiProof("aa11", bundle("aa11")), { repo: "https://github.com/acme/mcp", at: 1798242397000 });
  assert.equal(pypiProof("aa11", bundle("bb22")), null);
  assert.equal(pypiProof("aa11", { attestation_bundles: [{ publisher: { kind: "GitLab", repository: "acme/mcp" }, attestations: [] }] }), null);
});

test("repositories are compared by owner and name only", () => {
  assert.ok(sameRepo("https://github.com/Acme/MCP.git", "https://github.com/acme/mcp"));
  assert.ok(sameRepo("https://github.com/acme/mcp/", "https://github.com/acme/mcp/tree/main/x"));
  assert.ok(!sameRepo("https://github.com/acme/mcp-evil", "https://github.com/acme/mcp"));
  assert.ok(!sameRepo("https://github.com.evil.io/acme/mcp", "https://github.com/acme/mcp"));
  assert.ok(!sameRepo(null, null));
});

const now = Date.UTC(2026, 11, 29);
const proof: Proof = { repo: "https://github.com/acme/mcp", at: now - 8 * 86_400_000 };
type Input = Parameters<typeof verify>[0];
const reading: NonNullable<Input["reading"]> = { version: "1.2.3", files: 4, unread: 0, install: [], onLoad: [], outside: [], signals: [] };
const good: Input = {
  reading,
  item: { version: "9", codeCheckedVersion: "9", codeRead: true, signals: [], deps: [], depsVersion: "9", repoUrl: "https://github.com/acme/mcp" },
  version: "1.2.3", proof, now,
};
const passed = (x: Partial<typeof good>) => verify({ ...good, ...x }).filter((s) => s.ok).length;

test("all six pass only together", () => {
  assert.equal(passed({}), 6);
  const without = (x: Partial<typeof good>, id: string) => assert.deepEqual(verify({ ...good, ...x }).filter((s) => !s.ok).map((s) => s.id), [id]);
  const signal = (ruleId: string, severity: "info" | "low") => ({ ...good.item, signals: [{ ruleId, severity, message: "m", evidence: "e" }] });
  without({ reading: { ...reading, unread: 1 } }, "code");
  without({ item: signal("code.known-vuln", "low") }, "vulns");
  without({ item: signal("code.dep-vuln", "info") }, "vulns"); // a note for the reader, but still a known vulnerability
  without({ item: { ...good.item, deps: null } }, "vulns"); // its parts were never asked about
  without({ item: { ...good.item, depsVersion: "8" } }, "vulns");
  without({ item: signal("code.pipe-run", "low") }, "patterns");
  without({ reading: { ...reading, install: ["postinstall: node x.js"] } }, "install");
  assert.deepEqual(verify({ ...good, proof: null }).slice(4), [{ id: "source", ok: null }, { id: "age", ok: null }]); // no signature, and not compared with its source yet
  assert.deepEqual(verify({ ...good, proof: undefined }).slice(4), [{ id: "source", ok: null }, { id: "age", ok: null }]); // npm did not answer
  without({ proof: { ...proof, repo: "https://github.com/other/mcp" } }, "source");
  without({ proof: { ...proof, at: now - 2 * 86_400_000 } }, "age");
});

test("without a signature DuoM's own comparison with the source counts, when every file is the same", () => {
  const origin = { repo: "https://github.com/acme/mcp", at: now - 8 * 86_400_000, files: 3, same: 3 };
  assert.deepEqual(verify({ ...good, proof: null, origin }).slice(4), [{ id: "source", ok: true, how: "matched" }, { id: "age", ok: true }]);
  const source = (x: Partial<typeof origin>) => verify({ ...good, proof: null, origin: { ...origin, ...x } })[4].ok;
  assert.equal(source({ same: 2 }), false);
  assert.equal(source({ files: 0, same: 0 }), false); // nothing compared is not "the same"
  assert.equal(source({ repo: "https://github.com/other/mcp" }), false);
  assert.equal(verify({ ...good, proof: null, origin: { ...origin, at: now - 86_400_000 } })[5].ok, false);
  assert.equal(verify({ ...good, proof: undefined, origin })[4].ok, true); // npm did not answer: ours holds
  assert.equal(verify({ ...good, proof: { ...proof, repo: "https://github.com/other/mcp" }, origin })[4].ok, false); // signed as something else
});

test("a problem in a used package that can only stop the server is a note, once somebody read it", () => {
  const vulns = (evidence: string, ruleId = "code.dep-vuln-major") => verify({ ...good, item: { ...good.item, signals: [{ ruleId, severity: "info", message: "m", evidence }] } })[1];
  assert.deepEqual(vulns("zod@3.25.76: GHSA-mrhx-c7xc-m3w5"), { id: "vulns", ok: true, how: "crash" });
  assert.equal(vulns("zod@3.25.76: GHSA-mrhx-c7xc-m3w5; uuid@8.3.2: GHSA-xxxx-xxxx-xxxx").ok, false);
  assert.equal(vulns("zod@3.25.76: GHSA-mrhx-c7xc-m3w5, GHSA-a, GHSA-b +1").ok, false);
  assert.equal(vulns("zod@3.25.76: GHSA-mrhx-c7xc-m3w5", "code.known-vuln").ok, false);
  assert.equal(vulns("").ok, false);
});

test("a note that is no risk does not count against it, and an unread version passes nothing about code", () => {
  assert.equal(passed({ item: { ...good.item, signals: [{ ruleId: "code.newer-release", severity: "info", message: "m", evidence: "e" }] } }), 6);
  assert.deepEqual(verify({ ...good, item: { ...good.item, codeCheckedVersion: "8" } }).filter((s) => !s.ok).map((s) => s.id), ["code", "vulns", "patterns"]);
  assert.deepEqual(verify({ ...good, reading: { ...reading, version: "1.2.2" } }).filter((s) => !s.ok).map((s) => s.id), ["code", "patterns", "install"]);
});

test("what was not looked at is unknown, what was found stays found", () => {
  const ok = (x: Partial<typeof good>) => verify({ ...good, ...x }).slice(0, 4).map((s) => s.ok);
  const vuln = [{ ruleId: "code.known-vuln", severity: "high" as const, message: "m", evidence: "e" }];
  assert.deepEqual(ok({ reading: null, item: { ...good.item, codeCheckedVersion: null, codeRead: null } }), [null, null, null, null]);
  assert.deepEqual(ok({ item: { ...good.item, codeRead: false } })[0], false); // tried, and could not be read
  assert.deepEqual(ok({ item: { ...good.item, deps: null, signals: vuln } })[1], false);
  assert.deepEqual(ok({ reading: null, item: { ...good.item, signals: [{ ...vuln[0], ruleId: "code.pipe-run" }] } })[2], false);
});
