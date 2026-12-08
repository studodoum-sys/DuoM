import assert from "node:assert/strict";
import { test } from "node:test";
import { shapeProblem } from "./email-shape.ts";

test("email shape and provider ID rules", () => {
  assert.equal(shapeProblem("dasd@gmail.com"), "mailbox");
  assert.equal(shapeProblem("d.a.s.d.x.y@gmail.com"), null);
  assert.equal(shapeProblem("someone+duom@gmail.com"), null);
  assert.equal(shapeProblem("abc@naver.com"), "mailbox");
  assert.equal(shapeProblem("not-an-email"), "format");
  assert.equal(shapeProblem("me@company.io"), null);
});
