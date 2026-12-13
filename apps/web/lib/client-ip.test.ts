import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIp, fromAnthropic } from "./client-ip.ts";

test("clientIp: the first forwarded address; a sent cf-connecting-ip is not trusted", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  assert.equal(clientIp(h({ host: "duom.cloud", "cf-connecting-ip": "1.2.3.4", "x-forwarded-for": "5.5.5.5" })), "5.5.5.5");
  assert.equal(clientIp(h({ host: "duo-m.vercel.app", "x-forwarded-for": "5.5.5.5, 10.0.0.1" })), "5.5.5.5");
  assert.equal(clientIp(h({})), "local");
});

test("clientIp on Cloud Run: the address Google appended, not one the caller sent", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  assert.equal(clientIp(h({ "x-forwarded-for": "10.9.1.1, 203.0.113.7" }), true), "203.0.113.7");
  assert.equal(clientIp(h({ "x-forwarded-for": "203.0.113.7" }), true), "203.0.113.7");
  assert.equal(clientIp(h({}), true), "local");
});

test("fromAnthropic: only Anthropic's outbound ranges", () => {
  assert.equal(fromAnthropic("160.79.104.1"), true);
  assert.equal(fromAnthropic("160.79.111.255"), true);
  assert.equal(fromAnthropic("160.79.112.0"), false);
  assert.equal(fromAnthropic("153.61.223.9"), true);
  assert.equal(fromAnthropic("153.61.224.1"), false);
  assert.equal(fromAnthropic("2607:6bc0::1"), false);
  assert.equal(fromAnthropic("local"), false);
});
