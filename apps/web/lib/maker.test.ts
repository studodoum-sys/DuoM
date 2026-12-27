// Run: pnpm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanNote, fixedIn, lateFixes, makerLogin, makerPrefix, NOTE_MAX, toldEntry, untold } from "./maker.ts";

test("makerLogin: the account in the name, as written; domain names have none", () => {
  assert.equal(makerLogin("io.github.FunplayAI/godot"), "FunplayAI");
  assert.equal(makerLogin("com.acme/tool"), null);
  assert.equal(makerLogin("io.github.a_b/tool"), null);
});

test("makerPrefix: only real GitHub logins, lowercased", () => {
  assert.equal(makerPrefix("FunplayAI"), "io.github.funplayai/");
  assert.equal(makerPrefix("a-b-1"), "io.github.a-b-1/");
  assert.equal(makerPrefix(null), null);
  assert.equal(makerPrefix(""), null);
  assert.equal(makerPrefix("x%"), null, "LIKE wildcard");
  assert.equal(makerPrefix("a_b"), null, "LIKE wildcard");
  assert.equal(makerPrefix("x".repeat(40)), null);
});

test("lateFixes: a listed vulnerable version with a dated fix, as lib/code-scan.ts writes both", () => {
  const s = (ruleId: string, evidence: string) => ({ ruleId, evidence });
  const known = s("code.known-vuln", "@a/b@1.0.0: GHSA-1, GHSA-2 +3");
  assert.deepEqual(lateFixes([s("code.pipe-run", "x.js"), known, s("code.newer-release", "since 2026-11-03: @a/b@1.4.0")]), [
    { pkg: "@a/b", listed: "1.0.0", ids: ["GHSA-1", "GHSA-2"], fixed: "1.4.0", since: "2026-11-03" },
  ]);
  assert.deepEqual(lateFixes([known, s("code.newer-release", "@a/b@1.4.0")]), [], "date not known yet: wait for it");
  assert.deepEqual(fixedIn("@a/b@1.4.0"), { since: null, pkg: "@a/b", version: "1.4.0" });
  assert.deepEqual(lateFixes([s("code.newer-release", "since 2026-11-03: @a/b@1.4.0")]), []);
  assert.deepEqual(lateFixes(null), []);
});

test("untold: a maker hears about a listed version again only for another vulnerability", async () => {
  const f = { name: "io.github.a/b", pkg: "@a/b", listed: "1.0.0", ids: ["GHSA-1", "GHSA-2"] };
  const told = f.ids.map((id) => toldEntry(f, id));
  const ask = (more: Partial<typeof f>, names: [string, string[]][] = []) => untold({ ...f, ...more }, told, async () => new Map(names));
  assert.deepEqual(await untold(f, [], async () => new Map()), [], "the first email");
  assert.equal(await ask({}), null, "told already");
  assert.equal(await ask({ ids: ["GHSA-2"] }), null, "one was withdrawn");
  assert.deepEqual(await ask({ ids: [...f.ids, "GHSA-3"] }), ["GHSA-3"]);
  assert.equal(await ask({ ids: [...f.ids, "PYSEC-1"] }, [["PYSEC-1", ["CVE-1"]], ["GHSA-1", ["CVE-1"]]]), null, "another name for one of them");
  assert.deepEqual(await ask({ listed: "1.0.0-1" }), [], "another listed version");
  assert.deepEqual(await ask({ name: "io.github.a/b2" }), [], "another server");
});

test("cleanNote: trims, empty clears, too long refused", () => {
  assert.equal(cleanNote("  hi\r\nthere  "), "hi\nthere");
  assert.equal(cleanNote("   "), null);
  assert.equal(cleanNote(null), null);
  assert.equal(cleanNote("x".repeat(NOTE_MAX)), "x".repeat(NOTE_MAX));
  assert.equal(cleanNote("x".repeat(NOTE_MAX + 1)), undefined);
});
