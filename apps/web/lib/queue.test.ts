import assert from "node:assert/strict";
import test from "node:test";
import { queue } from "./queue.ts";

const most = async (lanes?: number) => {
  const turn = queue(lanes);
  let now = 0, top = 0;
  const work = (result: string | Error) => turn(async () => {
    top = Math.max(top, ++now);
    await new Promise((next) => setTimeout(next, 5));
    now--;
    if (result instanceof Error) throw result;
    return result;
  });
  const all = await Promise.allSettled([work("a"), work(new Error("odd")), work("c"), work("d")]);
  return { top, all: all.map((r) => (r.status === "fulfilled" ? r.value : "failed")) };
};

test("one at a time, and an error does not stop the next", async () => {
  assert.deepEqual(await most(), { top: 1, all: ["a", "failed", "c", "d"] });
});

test("as many at once as there are lanes", async () => {
  assert.deepEqual(await most(3), { top: 3, all: ["a", "failed", "c", "d"] });
});
