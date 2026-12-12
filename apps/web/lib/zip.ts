// Minimal zip reader for Python wheels: stored and deflated entries from the central directory. No zip64 (returns null).
import { inflateRawSync } from "node:zlib";

export function unzip(buf: Uint8Array, maxBytes: number): { path: string; data: Uint8Array }[] | null {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let end = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) return null;
  const count = v.getUint16(end + 10, true);
  let p = v.getUint32(end + 16, true);
  if (count === 0xffff || p === 0xffffffff) return null;
  const out: { path: string; data: Uint8Array }[] = [];
  let total = 0;
  try {
    for (let n = 0; n < count; n++) {
      if (v.getUint32(p, true) !== 0x02014b50) return null;
      const method = v.getUint16(p + 10, true);
      const size = v.getUint32(p + 20, true);
      const nameLen = v.getUint16(p + 28, true);
      const local = v.getUint32(p + 42, true);
      const path = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nameLen));
      p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      if (path.endsWith("/")) continue;
      if (v.getUint32(local, true) !== 0x04034b50) return null;
      const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const raw = buf.subarray(start, start + size);
      const data = method === 0 ? raw : method === 8 ? new Uint8Array(inflateRawSync(raw, { maxOutputLength: Math.max(1, maxBytes - total) })) : null;
      if (!data) continue; // other compression methods: skipped
      total += data.length;
      if (total > maxBytes) return null;
      out.push({ path, data });
    }
  } catch {
    return null; // truncated, corrupt, or inflated past the cap
  }
  return out;
}
