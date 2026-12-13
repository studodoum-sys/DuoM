import assert from "node:assert/strict";
import { test } from "node:test";
import { pickShelves } from "./skill-shelves.ts";

test("pickShelves: one skill per maker, official makers by count, no 'other' shelf but an 'other' chip last", () => {
  const r = (name: string, ownerName: string, category: string, featured = false, icon: string | null = null) => ({ name, ownerName, category, featured, icon });
  const rows = [
    r("skill/obra/a", "obra", "dev"), r("skill/obra/b", "obra", "dev"), r("skill/obra/c", "obra", "dev"),
    r("skill/ms/a", "microsoft", "dev", true), r("skill/ms/b", "microsoft", "cloud", true, "/i/ms.png"),
    r("skill/x/a", "x", "other"), r("skill/oa/a", "openai", "dev", true), r("skill/cf/a", "cloudflare", "cloud", true),
  ];
  const s = pickShelves(rows, 3, 2, 1);
  assert.deepEqual(s.popular.map((x) => x.name), ["skill/obra/a", "skill/ms/a", "skill/x/a"]);
  assert.deepEqual(s.makers, [
    { id: "microsoft", icon: "/i/ms.png", count: 2 },
    { id: "openai", icon: null, count: 1 },
    { id: "cloudflare", icon: null, count: 1 },
  ]);
  assert.deepEqual(s.chips, [{ id: "dev", total: 5 }, { id: "cloud", total: 2 }, { id: "other", total: 1 }]);
  assert.deepEqual(s.cats.map((c) => [c.id, c.total, c.rows.map((x) => x.name)]), [
    ["dev", 5, ["skill/obra/a", "skill/ms/a"]],
    ["cloud", 2, ["skill/ms/b", "skill/cf/a"]],
  ]);
});
