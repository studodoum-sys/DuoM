import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { batches, KEY, guideDay } from "./indexnow.ts";

const url = (loc: string, mod?: string) => `<url>\n<loc>${loc}</loc>\n${mod ? `<lastmod>${mod}</lastmod>\n` : ""}</url>\n`;
const xml = url("https://a.b/") + url("https://a.b/old", "2026-12-01T00:00:00.000Z") + url("https://a.b/?x=1&amp;y=2", "2026-12-24T12:00:00.000Z");
const now = Date.parse("2026-12-25T00:00:00Z");

test("batches: only what changed lately, or everything, a few at a time", () => {
  assert.deepEqual(batches(xml, 2, now), [["https://a.b/?x=1&y=2"]]);
  assert.deepEqual(batches(xml, undefined, now, 2), [["https://a.b/", "https://a.b/old"], ["https://a.b/?x=1&y=2"]]);
  assert.deepEqual(batches("<urlset></urlset>", 2, now), []);
});

test("guideDay: the day written in a Korean or English guide, or nothing when it is written another way", () => {
  assert.equal(guideDay("2026년 12월 31일")?.toISOString(), "2026-12-30T15:00:00.000Z");
  assert.equal(guideDay("2027년 1월 4일")?.toISOString(), "2027-01-03T15:00:00.000Z");
  assert.equal(guideDay("December 31, 2026")?.toISOString(), "2026-12-30T15:00:00.000Z");
  assert.equal(guideDay("soon"), undefined);
});

test("the key file search engines ask for is there and holds the key", () => {
  assert.equal(readFileSync(new URL(`../public/${KEY}.txt`, import.meta.url), "utf8"), KEY);
});
