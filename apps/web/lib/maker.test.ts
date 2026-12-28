// Run: pnpm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanNote, fixedIn, lateFixes, makerLogin, makerPrefix, NOTE_MAX, noted, raised, toldEntry, untold } from "./maker.ts";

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

test("a maker hears again when a vulnerability told before is now rated high, once", async () => {
  const f = { name: "io.github.a/b", pkg: "@a/b", listed: "1.0.0", ids: ["GHSA-1", "GHSA-2"] };
  const at = (...l: ("high" | "medium" | "low" | null)[]) => new Map(f.ids.map((id, i) => [id, l[i]] as const));
  const other = "io.github.a/b2 @a/b@1.0.0 GHSA-1";
  const first = noted(f, [other], f.ids, at("medium", "low"));
  assert.deepEqual(first, [other, toldEntry(f, "GHSA-1", "medium"), toldEntry(f, "GHSA-2", "low")]);
  assert.equal(await untold(f, first, async () => new Map()), null, "told, whatever its level was");
  assert.deepEqual(raised(f, first, at("high", "medium")), ["GHSA-1"], "medium is no reason to write");
  assert.deepEqual(raised(f, first, at(null, null)), [], "no answer is no news");
  const second = noted(f, first, f.ids, at("high", "low"));
  assert.deepEqual(raised(f, second, at("high", "low")), []);
  assert.deepEqual(raised(f, noted(f, second, f.ids, at("low", "low")), at("high", "low")), [], "down and up again");
  const old = f.ids.map((id) => toldEntry(f, id));
  assert.deepEqual(raised(f, old, at("high", "high")), [], "told before levels were kept");
  assert.deepEqual(noted(f, old, [], at("medium", null)), [toldEntry(f, "GHSA-1", "medium"), toldEntry(f, "GHSA-2")], "they get one without an email");
  assert.deepEqual(noted(f, first, [], at("high", "high")), first);
});

test("cleanNote: trims, empty clears, too long refused", () => {
  assert.equal(cleanNote("  hi\r\nthere  "), "hi\nthere");
  assert.equal(cleanNote("   "), null);
  assert.equal(cleanNote(null), null);
  assert.equal(cleanNote("x".repeat(NOTE_MAX)), "x".repeat(NOTE_MAX));
  assert.equal(cleanNote("x".repeat(NOTE_MAX + 1)), undefined);
});
