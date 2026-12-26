import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { api } from "./api.mjs";

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; delete process.env.DUOM_TEST; });

test("only a DuoM test run marks its requests as one", async () => {
  const sent = [];
  globalThis.fetch = async (_, init) => (sent.push(init.headers), Response.json({}));
  await api("/x", { a: 1 });
  process.env.DUOM_TEST = "1";
  await api("/x", { a: 1 });
  assert.deepEqual(sent.map((h) => h["x-duom-test"]), [undefined, "1"]);
});
