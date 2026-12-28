import assert from "node:assert/strict";
import { test } from "node:test";
import { betaUser } from "./beta.ts";

const day = (d: string) => new Date(`${d}T12:00:00Z`);

test("everyone is a beta user while places are left", () => {
  assert.equal(betaUser(day("2027-05-01"), undefined), true);
});

test("once the places are taken, whoever took the last one still is, the next one is not", () => {
  const last = day("2027-01-20");
  assert.equal(betaUser(day("2026-12-10"), last), true);
  assert.equal(betaUser(day("2027-01-20"), last), true);
  assert.equal(betaUser(new Date(last.getTime() + 1), last), false);
});
