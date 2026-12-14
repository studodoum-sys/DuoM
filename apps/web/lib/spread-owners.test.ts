import { test } from "node:test";
import assert from "node:assert/strict";
import { spreadOwners } from "./spread-owners.ts";

test("one item per maker first, the rest after, order kept", () => {
  const rows = [{ ownerName: "a", n: 1 }, { ownerName: "A", n: 2 }, { ownerName: "b", n: 3 }, { ownerName: null, n: 4 }, { ownerName: null, n: 5 }, { ownerName: "a", n: 6 }];
  assert.deepEqual(spreadOwners(rows).map((r) => r.n), [1, 3, 4, 5, 2, 6]);
});
