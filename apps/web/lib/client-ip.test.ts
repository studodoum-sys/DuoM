import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIp, dayId, fromAnthropic } from "./client-ip.ts";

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

test("clientIp: every address of one IPv6 network counts as one caller", () => {
  const ip = (v: string) => clientIp(new Headers({ "x-forwarded-for": v }), true);
  assert.equal(ip("2001:db8:1:2:aaaa::1"), "2001:db8:1:2::");
  assert.equal(ip("2001:DB8:1:2:bbbb:cccc:dddd:eeee"), "2001:db8:1:2::");
  assert.equal(ip("2001:db8::1"), "2001:db8:0:0::");
  assert.notEqual(ip("2001:db8:1:3::1"), ip("2001:db8:1:2::1"));
  assert.equal(ip("::ffff:203.0.113.7"), "203.0.113.7");
});

test("dayId: the same number for the same address, and no address in it", () => {
  assert.equal(dayId("203.0.113.7"), dayId("203.0.113.7"));
  assert.match(dayId("203.0.113.7"), /^[0-9a-f]{4}$/);
  assert.ok(new Set(Array.from({ length: 200 }, (_, i) => dayId(`203.0.113.${i}`))).size > 190);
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
