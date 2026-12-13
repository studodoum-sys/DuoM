import { test } from "node:test";
import assert from "node:assert/strict";
import { domainVerified, getJson, popularityScore, repoKey } from "./popularity.ts";

test("popularity: log scale keeps one outlier from burying the rest", () => {
  const old = new Date(Date.now() - 400 * 86_400_000);
  const huge = popularityScore({ stars: null, downloads: 285_000, updatedAt: old, domainVerified: false });
  const normal = popularityScore({ stars: 2_000, downloads: 3_600, updatedAt: new Date(), domainVerified: true });
  assert.ok(normal > huge, `${normal} should beat ${huge}`);
  assert.equal(popularityScore({ stars: null, downloads: null, updatedAt: null, domainVerified: false }), 0);
  assert.equal(popularityScore({ stars: 1e9, downloads: 1e9, updatedAt: new Date(), domainVerified: true }), 100);
});

test("popularity: a big download count no longer saturates, and a domain alone can't lift a niche server", () => {
  const now = new Date();
  // 1M and 3M weekly downloads used to both hit the cap.
  assert.ok(popularityScore({ stars: null, downloads: 3_000_000, updatedAt: now, domainVerified: false }) > popularityScore({ stars: null, downloads: 1_000_000, updatedAt: now, domainVerified: false }));
  // A widely used server (20K stars, 3M downloads) beats a niche one with a verified domain (no stars, 46K downloads).
  const popular = popularityScore({ stars: 20_000, downloads: 3_000_000, updatedAt: now, domainVerified: false });
  const niche = popularityScore({ stars: null, downloads: 46_000, updatedAt: now, domainVerified: true });
  assert.ok(popular > niche + 20, `${popular} vs ${niche}`);
});

test("npm repository urls compare as owner/repo", () => {
  assert.equal(repoKey("git+https://github.com/Morluto/rea.git"), "morluto/rea");
  assert.equal(repoKey("git@github.com:a/b.git"), "a/b");
  assert.equal(repoKey("https://github.com/a/b/tree/main/pkg"), "a/b");
  assert.equal(repoKey("https://gitlab.com/a/b"), null);
  assert.ok(domainVerified("com.stripe/mcp"));
  assert.ok(!domainVerified("io.github.x/y"));
});

test("a failed download lookup reads as failed (undefined), not as not-found (null)", async () => {
  const real = globalThis.fetch;
  const answers = [500, 429, 404, 200];
  globalThis.fetch = (async () => { const st = answers.shift()!; return new Response(st === 200 ? "{\"downloads\":5}" : "", { status: st }); }) as typeof fetch;
  try {
    assert.equal(await getJson("x", 2, 1), undefined); // 500 then 429: gave up
    assert.equal(await getJson("x", 2, 1), null); // 404
    assert.deepEqual(await getJson("x", 2, 1), { downloads: 5 });
  } finally {
    globalThis.fetch = real;
  }
});
