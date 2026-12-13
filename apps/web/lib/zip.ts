// Minimal zip reader (Python wheels) and writer (skill downloads). Reader: stored and deflated entries from the central directory. No zip64 (returns null).
import { crc32, deflateRawSync, inflateRawSync } from "node:zlib";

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

// A .zip (deflate, UTF-8 names), enough for a skill folder; no dependency for ~40 lines.
export function zip(files: { path: string; data: string | Uint8Array }[]) {
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.path, "utf8");
    const raw = typeof f.data === "string" ? Buffer.from(f.data, "utf8") : Buffer.from(f.data);
    const data = deflateRawSync(raw);
    const head = (sig: number, size: number) => {
      const b = Buffer.alloc(size);
      b.writeUInt32LE(sig, 0);
      return b;
    };
    // Shared fields: version 20, flag 0x800 (UTF-8 name), deflate, date 1980-01-01, crc, sizes, name length.
    const fields = (b: Buffer, at: number) => {
      b.writeUInt16LE(20, at);
      b.writeUInt16LE(0x800, at + 2);
      b.writeUInt16LE(8, at + 4);
      b.writeUInt16LE(0, at + 6);
      b.writeUInt16LE(0x21, at + 8);
      b.writeUInt32LE(crc32(raw), at + 10);
      b.writeUInt32LE(data.length, at + 14);
      b.writeUInt32LE(raw.length, at + 18);
      b.writeUInt16LE(name.length, at + 22);
    };
    const l = head(0x04034b50, 30);
    fields(l, 4);
    const c = head(0x02014b50, 46);
    c.writeUInt16LE(20, 4);
    fields(c, 6);
    c.writeUInt32LE(offset, 42);
    local.push(l, name, data);
    central.push(c, name);
    offset += l.length + name.length + data.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, dir, end]);
}
