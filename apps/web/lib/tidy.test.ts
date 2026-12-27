import assert from "node:assert/strict";
import { test } from "node:test";
import { tidySteps } from "./tidy.ts";

test("only large indexes are rebuilt, the smallest first, and what a stopped run left is dropped before", () => {
  const rows = [
    { name: "items_search_trgm", bytes: 60_000_000, valid: true },
    { name: "items_list_index_ccnew", bytes: 9_000_000, valid: false },
    { name: "items_pkey", bytes: 8_000_000, valid: true },
    { name: "items_type_index", bytes: 900_000, valid: true },
  ];
  assert.deepEqual(tidySteps(rows), [
    'drop index concurrently if exists "items_list_index_ccnew"',
    'reindex index concurrently "items_pkey"',
    'reindex index concurrently "items_search_trgm"',
  ]);
});

test("an index that is not ready for another reason is left alone, and a name cannot end the statement", () => {
  assert.deepEqual(tidySteps([{ name: "items_new", bytes: 9_000_000, valid: false }, { name: 'a"b', bytes: 9_000_000, valid: true }]), ['reindex index concurrently "a""b"']);
});
