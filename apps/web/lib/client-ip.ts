// The visitor's address. duom.cloud is served through Cloudflare, so x-forwarded-for there is a Cloudflare server shared by
// many visitors; Cloudflare puts the visitor in cf-connecting-ip.
// shortcut: cf-connecting-ip is trusted on the duom.cloud host without checking the request came from Cloudflare's ranges; a
// caller reaching Vercel directly with that host could pick its own address. Check the ranges if the limits ever guard money.
export function clientIp(h: Headers) {
  const viaCloudflare = h.get("host") === "duom.cloud" && h.get("cf-connecting-ip");
  return viaCloudflare || h.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
