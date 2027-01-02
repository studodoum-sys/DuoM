import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { stepNames, stepsEnabled } from "./step.ts";

const stepName = z.enum(stepNames);

test("counting begins at midnight in Korea on January 4", () => {
  assert.equal(stepsEnabled(Date.parse("2027-01-03T14:59:59.999Z")), false);
  assert.equal(stepsEnabled(Date.parse("2027-01-03T15:00:00Z")), true);
});

test("accept only the four exact step names", () => {
  for (const name of ["copy", "check", "result", "taste"]) assert.equal(stepName.parse(name), name);
  for (const value of ["copy ", "step:copy", "other", { step: "copy" }, null]) {
    assert.equal(stepName.safeParse(value).success, false);
  }
});
