import assert from "node:assert/strict";
import { test } from "node:test";
import { badgeSvg, badgeText } from "./badge.ts";

test("badge text follows the highest signal level", () => {
  assert.equal(badgeText(null).text, "not listed");
  assert.equal(badgeText({ signalCount: 0, signalLevel: null }).text, "no risk signals");
  assert.equal(badgeText({ signalCount: 2, signalLevel: "high" }).text, "high risk · 2");
  assert.equal(badgeText({ signalCount: 3, signalLevel: "medium" }).text, "caution · 3");
  assert.equal(badgeText({ signalCount: 1, signalLevel: "low" }).text, "info · 1");
  const svg = badgeSvg(badgeText({ signalCount: 0, signalLevel: null }));
  assert.match(svg, /^<svg [^>]*width="\d+" height="20"/);
  assert.match(svg, />no risk signals</);
});
