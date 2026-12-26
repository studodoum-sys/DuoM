import assert from "node:assert/strict";
import { test } from "node:test";
import { GOALS, offered } from "./start.ts";

const cards = GOALS.flatMap((g) => g.picks.map((p) => ({ name: p.name, signalLevel: null as string | null })));

test("a pick with a high risk signal, or gone from the catalog, is not offered; an emptied goal goes too", () => {
  assert.equal(offered(cards).length, GOALS.length);
  const [first] = GOALS[0].picks;
  const left = offered(cards.map((c) => (c.name === first.name ? { ...c, signalLevel: "high" } : c)));
  assert.ok(left[0].picks.length > 0 && !left[0].picks.some((p) => p.name === first.name));
  const gone = new Set(GOALS[1].picks.map((p) => p.name));
  assert.ok(!offered(cards.filter((c) => !gone.has(c.name))).some((g) => g.id === GOALS[1].id));
});

test("a server is recommended once", () => assert.equal(new Set(cards.map((c) => c.name)).size, cards.length));
