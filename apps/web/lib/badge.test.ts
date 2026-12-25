import assert from "node:assert/strict";
import { test } from "node:test";
import { badgeSvg, badgeText, textWidth } from "./badge.ts";

const s = (o: object) => ({ signalCount: 0, signalLevel: null, ...o });

test("badge follows the highest signal level", () => {
  assert.equal(badgeText(null).text, "not listed");
  assert.equal(badgeText(s({})).text, "no signals");
  assert.equal(badgeText(s({ signalCount: 2, signalLevel: "high" })).text, "high risk · 2");
  assert.equal(badgeText(s({ signalCount: 3, signalLevel: "medium" })).text, "caution · 3");
  assert.equal(badgeText(s({ signalCount: 1, signalLevel: "low" })).text, "low · 1");
});

test("badge never says no signals before the code was read, and counts info signals", () => {
  assert.equal(badgeText(s({ pending: true })).text, "not checked");
  assert.equal(badgeText(s({ pending: true, signalCount: 1, signalLevel: "high" })).text, "high risk · 1");
  assert.equal(badgeText(s({ infoCount: 2 })).text, "info · 2");
  assert.equal(badgeText(s({ unread: true })).text, "code not read");
  assert.equal(badgeText(s({ unread: true, signalCount: 1, signalLevel: "medium" })).text, "caution · 1");
});

test("badge text is as wide as shields.io makes it", () => {
  // textLength in its own badges, to a pixel (it makes every width an odd number).
  for (const [text, width] of [["v1.4.7", 35], ["AGPL-3.0", 51]] as const) assert.ok(Math.abs(textWidth(text) - width) <= 1, `${text} ${textWidth(text)}`);
});

test("badge svg shows the text", () => {
  assert.match(badgeSvg(badgeText(s({}))), /^<svg [^>]*width="\d+" height="20".*>no signals<\/text>/);
});
