import { createHmac, randomBytes } from "node:crypto";

// The visitor's address, for the per-IP limits. duom.cloud is served by Cloud Run (Google's front end) and the CLI's API
// by Vercel; neither has Cloudflare in front (2026-12-13), so cf-connecting-ip is not trusted: anyone could send it.
// Vercel overwrites x-forwarded-for with the visitor, so its first entry is real. Google's front end keeps a client-sent
// x-forwarded-for and appends the visitor after it: there the last entry is the real one (a made-up first entry used to
// get past every limit). Cloud Run sets K_SERVICE.
export function clientIp(h: Headers, cloudRun = !!process.env.K_SERVICE) {
  const list = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  return network((cloudRun ? list.at(-1) : list[0]) || "local");
}

// One home or server on IPv6 has a whole /64 network of addresses to send from, 2^64 of them: counted one by one, no limit
// ever stopped it. The network is the caller. IPv4, also when written as IPv6, stays as it is.
function network(ip: string) {
  const old = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1];
  if (old || !ip.includes(":") || !URL.canParse(`http://[${ip}]`)) return old ?? ip;
  const [head, tail] = new URL(`http://[${ip}]`).hostname.slice(1, -1).split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  return `${[...left, ...Array<string>(8 - left.length - right.length).fill("0"), ...right].slice(0, 4).join(":")}::`;
}

// For counts that run a whole day: one of 65,536 numbers, so about as many IPv4 addresses share each and none can be read
// back from it. The key is made anew at every start and never leaves this process.
const KEY = randomBytes(32);
export const dayId = (ip: string) => createHmac("sha256", KEY).update(ip).digest("hex").slice(0, 4);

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
