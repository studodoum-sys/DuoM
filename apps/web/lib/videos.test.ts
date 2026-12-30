import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, VIDEOS } from "./videos.ts";

test("every tool of a video is explained, every explanation is used, and no video is listed twice", () => {
  const used = new Set(VIDEOS.flatMap((v) => v.tools));
  assert.deepEqual([...used].sort(), Object.keys(TOOLS).sort());
  assert.equal(new Set(VIDEOS.map((v) => v.id)).size, VIDEOS.length);
  for (const v of VIDEOS) assert.equal(new Set(v.tools).size, v.tools.length, v.title);
});
