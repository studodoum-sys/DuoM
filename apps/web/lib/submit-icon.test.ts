import assert from "node:assert/strict";
import { test } from "node:test";
import { parseIcon } from "./submit-icon.ts";

const url = (bytes: number[] | string, type = "png") => `data:image/${type};base64,${Buffer.from(typeof bytes === "string" ? bytes : Uint8Array.from(bytes)).toString("base64")}`;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1];

test("an icon is taken by its bytes", () => {
  assert.equal(parseIcon(url(PNG))?.type, "png");
  assert.equal(parseIcon(url("<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>")), null); // SVG named PNG
  assert.equal(parseIcon(url(PNG, "svg+xml")), null);
  assert.equal(parseIcon("/icons/abc.png"), null);
  assert.equal(parseIcon("https://example.com/a.png"), null);
  assert.equal(parseIcon(`data:image/png;base64,${"A".repeat(400_000)}`), null); // too long
});
