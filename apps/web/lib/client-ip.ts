// The visitor's address, for the per-IP limits. duom.cloud is served by Cloud Run (Google's front end) and the CLI's API
// by Vercel; neither has Cloudflare in front (2026-12-13), so cf-connecting-ip is not trusted: anyone could send it.
// Vercel overwrites x-forwarded-for with the visitor, so its first entry is real. Google's front end keeps a client-sent
// x-forwarded-for and appends the visitor after it: there the last entry is the real one (a made-up first entry used to
// get past every limit). Cloud Run sets K_SERVICE.
export function clientIp(h: Headers, cloudRun = !!process.env.K_SERVICE) {
  const list = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  return (cloudRun ? list.at(-1) : list[0]) || "local";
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
