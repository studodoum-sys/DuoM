import assert from "node:assert/strict";
import { test } from "node:test";
import { makerName, pickShelves, shelfNames, shelvesOf } from "./skill-shelves.ts";

test("pickShelves: one skill per maker, category rows skip what popular showed, 'other' chip last", () => {
  const r = (name: string, ownerName: string, category: string, featured = false, icon: string | null = null) => ({ name, ownerName, category, featured, icon });
  const rows = [
    r("skill/obra/a", "obra", "dev"), r("skill/obra/b", "obra", "dev"), r("skill/obra/c", "obra", "dev"),
    r("skill/ms/a", "microsoft", "dev", true), r("skill/ms/b", "microsoft", "cloud", true, "/i/ms.png"),
    r("skill/x/a", "x", "other"), r("skill/oa/a", "openai", "dev", true), r("skill/cf/a", "cloudflare", "cloud", true),
  ];
  const s = pickShelves(rows, 2, 2, 6);
  assert.deepEqual(s.popular.map((x) => x.name), ["skill/obra/a", "skill/ms/a"]);
  assert.deepEqual(s.makers, [
    { id: "microsoft", name: "Microsoft", count: 2, icon: "/i/ms.png" },
    { id: "openai", name: "OpenAI", count: 1, icon: null },
    { id: "cloudflare", name: "Cloudflare", count: 1, icon: null },
  ]);
  assert.deepEqual(s.chips, [{ id: "dev", total: 5 }, { id: "cloud", total: 2 }, { id: "other", total: 1 }]);
  assert.deepEqual(s.cats.map((c) => [c.id, c.rows.map((x) => x.name)]), [
    ["dev", ["skill/obra/b", "skill/oa/a"]],
    ["cloud", ["skill/ms/b", "skill/cf/a"]],
  ]);
  assert.equal(makerName("someone"), "someone");
});

test("shelves saved as names come back the same with the cards read fresh, without a skill hidden since", () => {
  const rows = Array.from({ length: 40 }, (_, i) => ({ name: `skill/o${i % 9}/${i}`, ownerName: `o${i % 9}`, category: ["dev", "cloud", "other"][i % 3], featured: i % 4 === 0, icon: null }));
  const saved = JSON.parse(JSON.stringify(shelfNames(rows))) as ReturnType<typeof shelfNames>;
  assert.deepEqual(shelvesOf(saved, rows), pickShelves(rows));
  assert.equal(saved.top[8], "skill/o8/8"); // every maker's first skill before any maker's second
  const gone = saved.popular[0];
  assert.ok(!shelvesOf(saved, rows.filter((r) => r.name !== gone)).popular.some((r) => r.name === gone));
});
