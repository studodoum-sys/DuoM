import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

// Fetches a URL taken from registry data without letting it reach this server's own network:
// https only, public IPs only (checked on every redirect hop), a size cap and a timeout.
// shortcut: DNS is checked before connecting, so a rebinding DNS server could still switch IPs; run icon jobs on a host with no private services before going public.

const PRIVATE = [
  /^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^::1$/, /^f[cd]/i, /^fe80/i, /^::ffff:(127|10|192\.168|169\.254)\./i, /^::$/,
];
export const isPrivateIp = (ip: string) => PRIVATE.some((r) => r.test(ip));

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
      u = new URL(res.headers.get("location")!, u);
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
