// The visitor's address: the first x-forwarded-for entry. duom.cloud is served by Cloud Run (Google's front end) and the
// CLI's API by Vercel; neither has Cloudflare in front any more (2026-12-13), so cf-connecting-ip is not trusted: anyone
// could send it. With the Cloudflare proxy back on, Cloudflare puts the visitor first in x-forwarded-for, so this still holds.
// shortcut: Google's front end keeps a client-sent x-forwarded-for and appends after it, so a caller can pick its first
// entry on Cloud Run; take the entry Google appended if the per-IP limits ever guard money.
export function clientIp(h: Headers) {
  return h.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

// Anthropic's published outbound ranges (platform.claude.com/docs/en/api/ip-addresses, checked 2026-12-11): every Claude
// connector user arrives from these, so one per-IP anonymous limit would be shared by all of them.
const ANTHROPIC = [["160.79.104.0", 21], ["153.61.208.0", 20]] as const;
const v4 = (ip: string) => {
  const p = ip.split(".").map(Number);
  return p.length === 4 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 255) ? ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0 : null;
};
export function fromAnthropic(ip: string) {
  const n = v4(ip);
  return n !== null && ANTHROPIC.some(([base, bits]) => (n >>> (32 - bits)) === (v4(base)! >>> (32 - bits)));
}
