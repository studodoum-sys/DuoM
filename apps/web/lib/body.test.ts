import assert from "node:assert/strict";
import { test } from "node:test";
import { auditBody, cappedBody, jsonArrayLength } from "./body.ts";

const req = (body: BodyInit | null) => new Request("https://x.dev", { method: "POST", body, ...(body instanceof ReadableStream && { duplex: "half" }) });

test("a body is read up to the cap, and not one byte of memory further than the chunk that passes it", async () => {
  assert.equal(await cappedBody(req('{"a":"한"}'), 100), '{"a":"한"}');
  assert.equal(await cappedBody(req(null), 100), "");
  assert.equal(await cappedBody(req("x".repeat(100)), 100), "x".repeat(100));
  assert.equal(await cappedBody(req("x".repeat(101)), 100), null);
  // No length given, never ending.
  let sent = 0;
  const endless = new ReadableStream({ pull: (c) => void (sent++, c.enqueue(new Uint8Array(60))) });
  assert.equal(await cappedBody(req(endless), 100), null);
  assert.ok(sent < 5, String(sent));
});

test("calls in one JSON-RPC body", () => {
  assert.equal(jsonArrayLength("[{},{},{}]"), 3);
  for (const one of ['{"a":[1,2]}', "", "[1,2", "null"]) assert.equal(jsonArrayLength(one), 0);
});

test("an audit request without \"from\" (every installed CLI) is taken; a wrong entry keeps its place", () => {
  assert.deepEqual(auditBody('{"servers":[{"key":"npm:a","version":"1.0.0"},"x",null]}'), { servers: [{ key: "npm:a", version: "1.0.0" }, {}, {}] });
  assert.equal(auditBody('{"servers":[],"from":"action"}')?.from, "action");
  for (const bad of ["", "{", "null", "[]", '{"servers":"x"}']) assert.equal(auditBody(bad), null);
});
