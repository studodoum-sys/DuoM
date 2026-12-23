import assert from "node:assert/strict";
import { test } from "node:test";
import { within } from "./within.ts";

test("an answer that never comes ends as null", async () => {
  assert.equal(await within(20, new Promise<string>(() => {})), null);
  assert.equal(await within(20, Promise.resolve("here")), "here");
});
