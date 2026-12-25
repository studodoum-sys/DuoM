import assert from "node:assert/strict";
import { test } from "node:test";
import { tooManyCodes } from "./code-mail-limit.ts";

const RESET = "/email-otp/request-password-reset";
test("one inbox gets five codes an hour, whoever asks and by whichever address", () => {
  const paths = [RESET, "/forget-password/email-otp", "/email-otp/send-verification-otp"];
  for (let i = 0; i < 5; i++) assert.equal(tooManyCodes(paths[i % 3], "Someone@example.com", `198.51.100.${i}`), false);
  assert.equal(tooManyCodes(RESET, "someone@example.com ", "198.51.100.9"), true);
  assert.equal(tooManyCodes(RESET, "other@example.com", "198.51.100.9"), false);
});
test("one caller sends twenty a day; typing a code or a password is not counted", () => {
  for (let i = 0; i < 20; i++) assert.equal(tooManyCodes(RESET, `p${i}@example.com`, "203.0.113.5"), false);
  assert.equal(tooManyCodes(RESET, "p99@example.com", "203.0.113.5"), true);
  assert.equal(tooManyCodes("/email-otp/verify-email", "p99@example.com", "203.0.113.5"), false);
  assert.equal(tooManyCodes(undefined, "p99@example.com", "203.0.113.5"), false);
});
