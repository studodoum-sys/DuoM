// What a package made to stop the server must not do: anyone can ask /compare for any npm or PyPI package.
import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { abilitiesOf } from "./abilities.ts";
import { untar } from "./content/tar.ts";
import { capped } from "./releases.ts";
import { timeLimit } from "./time-limit.ts";

test("untar refuses a file with a negative size, which sent it back to the same header for ever", () => {
  const head = Buffer.alloc(512);
  head.write("package/a.js");
  head.write("-1000\0", 124);
  head.write("0", 156);
  assert.throws(() => untar(gzipSync(Buffer.concat([head, Buffer.alloc(2048)]))), /size/);
});

test("timeLimit ends work that would never end, and hands back what does", () => {
  assert.equal(timeLimit(1000, () => 7), 7);
  assert.throws(() => timeLimit(50, () => { for (;;); }), /timed out/);
  assert.throws(() => timeLimit(1000, () => { throw new Error("its own"); }), /its own/);
});

test("abilitiesOf gives up on a file that takes too long; one it only cannot read is counted", async () => {
  await assert.rejects(abilitiesOf([{ path: "a.py", text: "exec(".repeat(400) }], { file: 200, all: 400 }), /timed out/);
  const ok = await abilitiesOf([{ path: "a.py", text: "import os\nos.getenv('ACME_KEY')\n" }]);
  assert.deepEqual([ok.files, ok.unread, ok.env[0]?.value], [1, 0, "ACME_KEY"]);
});

test("capped reads an answer up to its limit", async () => {
  assert.deepEqual(await capped(new Response('{"a":1}'), 100), { a: 1 });
  assert.equal(await capped(new Response(`"${"x".repeat(200)}"`), 100), null);
  assert.equal(await capped(new Response("not json"), 100), null);
});
