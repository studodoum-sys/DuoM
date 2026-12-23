import assert from "node:assert/strict";
import { test } from "node:test";
import { badgeSvg, badgeText, shortName, textWidth } from "./badge.ts";

const s = (o: object) => ({ name: "io.github.a/my-server", signalCount: 0, signalLevel: null, ...o });

test("badge names its server and follows the highest signal level", () => {
  assert.equal(badgeText(null).text, "not listed");
  assert.equal(badgeText(s({})).text, "my-server: no signals");
  assert.equal(badgeText(s({ signalCount: 2, signalLevel: "high" })).text, "my-server: high risk · 2");
  assert.equal(badgeText(s({ signalCount: 3, signalLevel: "medium" })).text, "my-server: caution · 3");
  assert.equal(badgeText(s({ signalCount: 1, signalLevel: "low" })).text, "my-server: low · 1");
  assert.equal(shortName("io.github.microsoft/playwright-mcp"), "playwright-mcp");
  assert.equal(shortName("x/" + "a".repeat(40)).length, 24);
});

test("badge never says no signals before the code was read, and counts info signals", () => {
  assert.equal(badgeText(s({ pending: true })).text, "my-server: not checked yet");
  assert.equal(badgeText(s({ pending: true, signalCount: 1, signalLevel: "high" })).text, "my-server: high risk · 1");
  assert.equal(badgeText(s({ infoCount: 2 })).text, "my-server: info · 2");
});

test("badge text is as wide as shields.io makes it", () => {
  // textLength in its own badges, to a pixel (it makes every width an odd number).
  for (const [text, width] of [["v1.4.7", 35], ["AGPL-3.0", 51]] as const) assert.ok(Math.abs(textWidth(text) - width) <= 1, `${text} ${textWidth(text)}`);
});

test("badge svg escapes the name", () => {
  const svg = badgeSvg(badgeText(s({ name: 'x/<a&"b>' })));
  assert.match(svg, /^<svg [^>]*width="\d+" height="20"/);
  assert.ok(!svg.includes("<a&"), svg);
  assert.match(svg, /&#60;a&#38;&#34;b&#62;: no signals/);
});
