import { test } from "node:test";
import assert from "node:assert/strict";
import { publishedAt } from "./releases.ts";

test("when the newest release came out, from the short answers of npm and PyPI", () => {
  const at = Date.parse("2026-12-25T23:46:43.390Z");
  assert.equal(publishedAt({ version: "2.6.0", _npmOperationalInternal: { host: "s3://npm-registry-packages-npm-production", tmp: `tmp/server-filesystem_2.6.0_${at}_0.9124357` } }), at);
  assert.equal(publishedAt({ info: { version: "1.2.3" }, urls: [{ upload_time_iso_8601: "2026-12-25T23:46:43.390000Z" }, { upload_time_iso_8601: "2026-12-26T00:00:00Z" }] }), at);
  for (const bad of [null, {}, { version: "1.0.0" }, { _npmOperationalInternal: { tmp: "tmp/x_1.0.0" } }, { info: {}, urls: [] }, { urls: [{ upload_time_iso_8601: "soon" }] }]) assert.equal(publishedAt(bad), null);
});
