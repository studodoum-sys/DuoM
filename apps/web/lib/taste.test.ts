import assert from "node:assert/strict";
import { test } from "node:test";
import { en } from "./i18n/en.ts";
import { tasteFacts } from "./taste.ts";

const at = (...values: string[]) => values.map((value) => ({ value, at: ["a.js:1"] }));
const none = { writes: [], deletes: [], runs: [], evals: [], hosts: [], tools: [] };

test("at most three things the code can do, the ones that touch the computer first", () => {
  const x = en.taste;
  assert.deepEqual(tasteFacts(none, x), []);
  assert.deepEqual(tasteFacts({ ...none, writes: at("*"), deletes: at("*"), tools: [1, 2] }, x), [x.both, "Gives your AI 2 tools"]);
  assert.deepEqual(tasteFacts({ ...none, writes: at("*") }, x), [x.writes]);
  assert.deepEqual(tasteFacts({ writes: at("*"), deletes: at("*"), runs: at("npm"), evals: at("exec"), hosts: at("a.com", "b.com", "c.com"), tools: [1] }, x), [x.both, x.runs, x.evals]);
});

test("one or two addresses are often a schema or a link, and an unknown one names nothing", () => {
  assert.deepEqual(tasteFacts({ ...none, hosts: at("schemas.microsoft.com", "*", "*.x.com") }, en.taste), []);
  assert.deepEqual(tasteFacts({ ...none, hosts: at("a.com", "b.com", "c.com", "*") }, en.taste), ["Names 3 internet addresses"]);
});
