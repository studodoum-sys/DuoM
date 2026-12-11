import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIp, fromAnthropic } from "./client-ip.ts";

test("clientIp: Cloudflare's visitor address on duom.cloud, the forwarded one elsewhere", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  assert.equal(clientIp(h({ host: "duom.cloud", "cf-connecting-ip": "1.2.3.4", "x-forwarded-for": "172.70.0.1" })), "1.2.3.4");
  assert.equal(clientIp(h({ host: "duo-m.vercel.app", "cf-connecting-ip": "6.6.6.6", "x-forwarded-for": "5.5.5.5, 10.0.0.1" })), "5.5.5.5");
  assert.equal(clientIp(h({ host: "duom.cloud", "x-forwarded-for": "5.5.5.5" })), "5.5.5.5");
  assert.equal(clientIp(h({})), "local");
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
