import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

// Fetches a URL taken from registry data without letting it reach this server's own network:
// https only, public IPs only (checked on every redirect hop), a size cap and a timeout.
// shortcut: DNS is checked before connecting, so a rebinding DNS server could still switch IPs; run icon jobs on a host with no private services before going public.

// Everything that is not the public internet. An IPv4 address written as IPv6 (::ffff:127.0.0.1) is checked against the
// IPv4 ranges by BlockList itself.
const PRIVATE = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) PRIVATE.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [["::", 96], ["64:ff9b::", 32], ["2002::", 16], ["fc00::", 7], ["fe80::", 9], ["ff00::", 8]] as const) PRIVATE.addSubnet(net, bits, "ipv6");
export const isPrivateIp = (ip: string) => PRIVATE.check(ip, isIP(ip) === 6 ? "ipv6" : "ipv4");

export async function publicHost(u: URL) {
  if (u.protocol !== "https:") return false;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) return !isPrivateIp(host);
  const addrs = await lookup(host, { all: true }).catch(() => []);
  return addrs.length > 0 && addrs.every((a) => !isPrivateIp(a.address));
}

export async function safeFetch(url: string, { maxBytes = 512 * 1024, timeoutMs = 6000, accept = "*/*" } = {}) {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const signal = AbortSignal.timeout(timeoutMs);
  for (let hop = 0; hop < 4; hop++) {
    if (!(await publicHost(u))) return null;
    const res = await fetch(u, { redirect: "manual", signal, headers: { accept, "user-agent": "DUOM-icon-fetcher/0.1" } }).catch(() => null);
    if (!res) return null;
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      const to = res.headers.get("location") ?? "";
      if (!URL.canParse(to, u)) return null;
      u = new URL(to, u);
      continue;
    }
    if (!res.ok || !res.body) return null;
    if (Number(res.headers.get("content-length") ?? 0) > maxBytes) return null;
    // Read with a running cap: Content-Length can lie or be missing.
    const chunks: Uint8Array[] = [];
    let size = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read().catch(() => ({ done: true, value: undefined }));
      if (done || !value) break;
      size += value.length;
      if (size > maxBytes) {
        reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    const body = new Uint8Array(size);
    let off = 0;
    for (const c of chunks) body.set(c, (off += c.length) - c.length);
    return { url: u.toString(), body, type: res.headers.get("content-type") ?? "" };
  }
  return null;
}
