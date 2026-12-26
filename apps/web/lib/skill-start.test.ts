import assert from "node:assert/strict";
import { test } from "node:test";
import { SKILL_GOALS } from "./skill-start.ts";
import { offered } from "./start.ts";

const cards = SKILL_GOALS.flatMap((g) => g.picks.map((p) => ({ name: p.name, signalLevel: null as string | null })));

test("each skill is picked once and named the way the catalog names skills", () => {
  assert.equal(new Set(cards.map((c) => c.name)).size, cards.length);
  assert.ok(cards.every((c) => /^skill\/[^/]+\/[^/]+\/[^/]+$/.test(c.name)));
});

test("a skill with a high risk signal is not offered, and a goal left empty goes too", () => {
  const own = SKILL_GOALS.filter((g) => g.id === "own").flatMap((g) => g.picks.map((p) => p.name));
  const left = offered(cards.map((c) => (own.includes(c.name) ? { ...c, signalLevel: "high" } : c)), SKILL_GOALS);
  assert.equal(left.length, SKILL_GOALS.length - 1);
  assert.ok(!left.some((g) => g.id === "own"));
});
