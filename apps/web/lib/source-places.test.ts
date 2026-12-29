import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { places } from "./source-places.ts";

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; });
const answer = (status: number) => { globalThis.fetch = async () => new Response("{}", { status }); };
const all = () => Array.fromAsync(places("a/b", "pkg", "1.0.0", Date.UTC(2026, 0, 1), "a".repeat(40)));

test("GitHub not answering is not the same as a version without a source", async () => {
  for (const status of [401, 403, 429, 500]) {
    answer(status);
    await assert.rejects(all(), /GitHub/, String(status));
  }
  globalThis.fetch = async () => { throw new Error("offline"); };
  await assert.rejects(all(), /GitHub/);
});

test("a repository or commit that is not there leaves the tags", async () => {
  for (const status of [404, 409, 422]) {
    answer(status);
    assert.ok((await all()).every((p) => p.startsWith("refs/tags/")));
  }
});
