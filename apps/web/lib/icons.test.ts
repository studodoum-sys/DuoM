// Run: pnpm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { sniff, usable, width } from "./image.ts";
import { isPrivateIp } from "./safe-fetch.ts";
import { faviconCandidates, iconSources } from "./icon-sources.ts";

const png = (w: number) => {
  const b = new Uint8Array(24);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  b[19] = w;
  return b;
};

test("sniffs by content and rejects tiny icons", () => {
  assert.equal(sniff(png(64)), "png");
  assert.equal(width(png(64), "png"), 64);
  assert.equal(usable(png(16)), null);
  assert.equal(usable(png(64)), "png");
  assert.equal(sniff(new TextEncoder().encode('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"/>')), "svg");
  assert.equal(sniff(new TextEncoder().encode("<html><body>not an image")), null);
  const ico = new Uint8Array(6 + 32);
  ico.set([0, 0, 1, 0, 2, 0]);
  ico[6] = 16;
  ico[22] = 0; // second entry: 256px
  assert.equal(width(ico, "ico"), 256);
});

test("private addresses are blocked", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.0.16", "172.20.0.1", "169.254.169.254", "::1", "fd00::1", "100.64.0.1", "::ffff:7f00:1", "::ffff:a9fe:a9fe", "::ffff:172.16.0.1", "64:ff9b::7f00:1", "2002:7f00:1::", "fec0::1", "ff02::1", "224.0.0.1", "255.255.255.255", "::"]) assert.ok(isPrivateIp(ip), ip);
  for (const ip of ["8.8.8.8", "140.82.112.3", "2606:4700::1111", "::ffff:8.8.8.8"]) assert.ok(!isPrivateIp(ip), ip);
});

test("favicon candidates: apple-touch first, then largest, then /favicon.ico", () => {
  const html = '<link rel="icon" href="/a16.png" sizes="16x16"><link rel="icon" sizes="64x64" href="/a64.png"><link href="https://cdn.x/apple.png" rel="apple-touch-icon"><link rel="mask-icon" href="/m.svg">';
  assert.deepEqual(faviconCandidates(html, "https://ex.com/page"), ["https://cdn.x/apple.png", "https://ex.com/a64.png", "https://ex.com/a16.png", "https://ex.com/favicon.ico"]);
});

test("icon sources: domain namespace gives a site, github namespace gives the account login", () => {
  assert.deepEqual(iconSources({ name: "ai.ankimcp/anki", version: "1" }, null), { registry: [], sites: ["https://ankimcp.ai"], githubLogin: null, repoOwner: null });
  const g = iconSources({ name: "io.github.acme/x", version: "1", icons: [{ src: "http://insecure/i.png" }, { src: "https://a/i.png" }] } as never, "https://acme.dev/docs");
  assert.deepEqual(g, { registry: ["https://a/i.png"], sites: ["https://acme.dev"], githubLogin: "acme", repoOwner: null });
  // The declared repo owner: last resort for domain namespaces.
  assert.equal(iconSources({ name: "com.x/y", version: "1", repository: { url: "https://github.com/OrgX/y" } }, null).repoOwner, "OrgX");
});
