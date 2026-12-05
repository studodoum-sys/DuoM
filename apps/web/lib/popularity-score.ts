// Pure: shared by the popularity job and the cards (which explain the score in a tooltip).
const DAY = 24 * 3600_000;

// Popularity score, 0–100. Log scales, so one outlier (bots or CI pulling a package) can't bury everything else,
// and a remote-only server (no package to download) still scores on stars, freshness and verification.
//   45 × log10(1 + stars) / 5        (100K stars = full 45)
//   40 × log10(1 + downloads) / 7    (10M weekly npm + PyPI downloads = full 40; 1M no longer saturates)
//   10 × freshness                   (updated today = 10, falls to 0 over a year)
//    5 if the namespace is a verified domain (com.stripe/…: the registry checked DNS or HTTP)
// The docs (/docs#popularity) show the same formula; change both together.
export function popularityParts(p: { stars: number | null; downloads: number | null; updatedAt: Date | null; domainVerified: boolean }) {
  const part = (n: number | null, full: number) => Math.min(1, Math.log10(1 + (n ?? 0)) / full);
  const age = p.updatedAt ? (Date.now() - new Date(p.updatedAt).getTime()) / DAY : Infinity;
  const r = (n: number) => Math.round(n * 10) / 10;
  return { stars: r(45 * part(p.stars, 5)), downloads: r(40 * part(p.downloads, 7)), fresh: r(10 * Math.max(0, 1 - age / 365)), domain: p.domainVerified ? 5 : 0 };
}

export function popularityScore(p: Parameters<typeof popularityParts>[0]) {
  const x = popularityParts(p);
  return Math.round((x.stars + x.downloads + x.fresh + x.domain) * 10) / 10;
}

export const domainVerified = (name: string) => !name.startsWith("io.github.") && /^[a-z0-9-]+\.[a-z0-9.-]+\//i.test(name);
