// Run: pnpm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanNote, makerPrefix, NOTE_MAX } from "./maker.ts";

test("makerPrefix: only real GitHub logins, lowercased", () => {
  assert.equal(makerPrefix("FunplayAI"), "io.github.funplayai/");
  assert.equal(makerPrefix("a-b-1"), "io.github.a-b-1/");
  assert.equal(makerPrefix(null), null);
  assert.equal(makerPrefix(""), null);
  assert.equal(makerPrefix("x%"), null, "LIKE wildcard");
  assert.equal(makerPrefix("a_b"), null, "LIKE wildcard");
  assert.equal(makerPrefix("x".repeat(40)), null);
});

test("cleanNote: trims, empty clears, too long refused", () => {
  assert.equal(cleanNote("  hi\r\nthere  "), "hi\nthere");
  assert.equal(cleanNote("   "), null);
  assert.equal(cleanNote(null), null);
  assert.equal(cleanNote("x".repeat(NOTE_MAX)), "x".repeat(NOTE_MAX));
  assert.equal(cleanNote("x".repeat(NOTE_MAX + 1)), undefined);
});
