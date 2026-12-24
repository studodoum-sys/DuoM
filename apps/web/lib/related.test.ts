import assert from "node:assert/strict";
import { test } from "node:test";
import { type RelatedRow, relatedServers } from "./related.ts";

const row = (name: string, title: string, description: string, more: Partial<RelatedRow> = {}): RelatedRow => ({ name, title, description, ownerName: name.split("/")[0], popularity: 10, offered: true, ...more });
const filler = Array.from({ length: 40 }, (_, i) => row(`f${i}/x`, `Thing${i}`, `does thing${i} with an api`));

test("similar servers share telling words, one per maker", () => {
  const out = relatedServers([
    row("a/slicer", "Anycubic Slicer", "slice models for a printer"),
    row("b/slicer", "Cad Slicer", "slice stl models"),
    row("b/slicer2", "Cad Slicer Two", "slice stl models"),
    row("a/other", "Slicer Helper", "slice models for a printer"),
    ...filler,
  ]);
  assert.deepEqual(out.get("a/slicer"), ["b/slicer"]); // not a second one of maker b, nor maker a's own
  assert.equal(out.get("f1/x"), undefined); // only common words
});

test("left out: one stray word, a stranger's server under the same name, and servers not to be offered", () => {
  const out = relatedServers([
    row("g/defender", "Defender", "json rpc for endpoints"),
    row("s/rpc", "Solana Rpc", "chain access"),
    row("ms/play", "Playwright", "browser automation"),
    row("x/play", "playwright", "browser automation"),
    row("y/play", "Playwright Report", "read reports"),
    row("z/play", "Playwright Bad", "browser automation", { offered: false }),
    ...filler,
  ]);
  assert.equal(out.get("g/defender"), undefined);
  assert.deepEqual(out.get("ms/play"), ["y/play"]);
  assert.ok(out.get("z/play")?.length); // its own page still has a list
});
