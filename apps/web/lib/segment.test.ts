import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeSegment } from "./segment.ts";

test("decodeSegment: decodes normal segments, keeps malformed ones instead of throwing", () => {
  assert.equal(decodeSegment("io.github.a%2Fb"), "io.github.a/b");
  assert.equal(decodeSegment("%E0%A4%A"), "%E0%A4%A");
  assert.equal(decodeSegment("100%"), "100%");
});
