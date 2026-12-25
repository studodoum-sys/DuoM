import { test } from "node:test";
import assert from "node:assert/strict";
import { readStopToken, stopToken } from "./watch-link.ts";

test("stop token round-trips and refuses a tampered one", () => {
  process.env.BETTER_AUTH_SECRET = "test-secret";
  const t = stopToken("u1");
  assert.equal(readStopToken(t), "u1");
  assert.equal(readStopToken(t.replace(/^u1/, "u2")), null);
  assert.equal(readStopToken(t.slice(0, -2)), null);
  assert.equal(readStopToken("nonsense"), null);
  assert.equal(readStopToken(stopToken("u1", "maker"), "maker"), "u1");
  assert.equal(readStopToken(t, "maker"), null, "a watch link does not stop maker emails");
  assert.equal(readStopToken(stopToken("u1", "quiet")), null, "turning the nothing-new email off does not stop the alerts");
});
