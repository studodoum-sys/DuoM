import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import test from "node:test";
import { changesOf } from "./changes.ts";
import { fetchPackage } from "./package-fetch.ts";
import type { Reading } from "./reading.ts";
import { ownPart, signsOf, stepsSince } from "./release-signs.ts";

const base: Reading = {
  type: "pypi", id: "acme-mcp", version: "1.0.0", files: 3, unread: 0, hosts: [], env: [], runs: [], writes: [], deletes: [], reads: [], evals: [], listens: [],
  tools: [], signals: [], install: [], onLoad: [], outside: ["fork@github:acme/fork#a1"], deps: ["zod"], publisher: "acme", maintainers: ["acme"], provenance: true, archive: null,
};

test("the bell rings for how hacked releases start, not for what updates usually bring", () => {
  const usual = changesOf(base, { ...base, hosts: [{ value: "eu.acme.dev", at: ["a.py:1"] }], runs: [{ value: "git", at: ["a.py:2"] }], outside: ["fork@github:acme/fork#b2"], deps: ["zod", "axios"], publisher: "someone", provenance: false, signals: [{ ruleId: "code.install-script", severity: "low", message: "", evidence: "" }] });
  assert.deepEqual(signsOf(usual, []), []);
  const odd = changesOf(base, { ...base, install: ["preinstall: node setup.mjs"], onLoad: [{ value: "curl (acme/__init__.py)", at: ["acme/__init__.py:9"] }], outside: [...base.outside, "x@github:who/x"], signals: [{ ruleId: "code.python-start", severity: "medium", message: "", evidence: "acme.pth" }] });
  assert.deepEqual(signsOf(odd, ["easy-day"]).map((s) => `${s.kind} ${s.text}`), ["signal code.python-start", "install preinstall: node setup.mjs", "onLoad curl (acme/__init__.py)", "outside x@github:who/x", "youngDep easy-day"]);
  assert.deepEqual([ownPart("repowise", "repowise-grammars"), ownPart("@acme/mcp", "@acme/core"), ownPart("mcp-a", "mcp-b"), ownPart("axios", "plain-crypto-js")], [true, true, false, false]);
});

test("each new release is compared with the one below it, not with the one before it in time", () => {
  const all = [["1.9.0", 1], ["1.10.0", 2], ["2.0.0", 3], ["2.1.0-beta.1", 9], ["1.10.1", 8], ["2.0.1", 7]].map(([version, at]) => ({ version: String(version), at: Number(at) }));
  assert.deepEqual(stepsSince(all, 5).map((s) => `${s.from}>${s.to}`), ["1.10.0>1.10.1", "2.0.0>2.0.1"]);
  assert.deepEqual(stepsSince([{ version: "1.0.0", at: 9 }], 5), [], "a first release has nothing before it");
});

test("npm: a binding.gyp runs at install without any script, and parts from outside the registry are named", async (t) => {
  const block = (name: string, text: string) => {
    const h = Buffer.alloc(512);
    h.write(name, 0);
    h.write(text.length.toString(8).padStart(11, "0"), 124);
    h.write("0", 156);
    h.write("ustar", 257);
    return Buffer.concat([h, Buffer.from(text), Buffer.alloc((512 - (text.length % 512)) % 512)]);
  };
  const tarball = gzipSync(Buffer.concat([block("package/index.js", "1"), block("package/binding.gyp", "{}"), Buffer.alloc(1024)]));
  const meta = { version: "1.0.0", dist: { tarball: "https://registry.npmjs.org/a/-/a-1.0.0.tgz" }, dependencies: { zod: "^4", here: "npm:zod@4" }, optionalDependencies: { "@acme/setup": "github:acme/x#79ac49", other: "acme/other" } };
  let scripts: Record<string, string> = {};
  t.mock.method(globalThis, "fetch", async (url: string) => (url.endsWith(".tgz") ? new Response(tarball) : Response.json({ ...meta, scripts })));
  const p = await fetchPackage("npm", "a", "1.0.0");
  assert.equal(p?.scripts.install, "node-gyp rebuild (binding.gyp)");
  assert.deepEqual(p?.outside, ["@acme/setup@github:acme/x#79ac49", "other@acme/other"]);
  scripts = { install: "node build.js" };
  assert.equal((await fetchPackage("npm", "a", "1.0.0"))?.scripts.install, "node build.js");
});
