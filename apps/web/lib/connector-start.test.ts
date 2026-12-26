import assert from "node:assert/strict";
import { test } from "node:test";
import { CONNECTOR_GOALS } from "./connector-start.ts";
import { offered } from "./start.ts";

test("each connector is picked once, and one with a high risk signal is not offered", () => {
  const cards = CONNECTOR_GOALS.flatMap((g) => g.picks.map((p, i) => ({ name: p.name, signalLevel: i ? null : "high" })));
  assert.equal(new Set(cards.map((c) => c.name)).size, cards.length);
  assert.deepEqual(offered(cards, CONNECTOR_GOALS).flatMap((g) => g.picks.map((p) => p.name)), cards.filter((c) => !c.signalLevel).map((c) => c.name));
});
