import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import { unzip } from "./zip.ts";

// A zip built by hand: local headers, central directory, end record.
function makeZip(entries: { path: string; text: string; deflate: boolean }[]) {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let off = 0;
  for (const e of entries) {
    const raw = Buffer.from(e.text);
    const data = e.deflate ? deflateRawSync(raw) : raw;
    const name = Buffer.from(e.path);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(e.deflate ? 8 : 0, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(e.deflate ? 8 : 0, 10);
    c.writeUInt32LE(data.length, 20);
    c.writeUInt32LE(raw.length, 24);
    c.writeUInt16LE(name.length, 28);
    c.writeUInt32LE(off, 42);
    parts.push(local, name, data);
    central.push(c, name);
    off += 30 + name.length + data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...parts, cd, end]));
}

test("unzip: reads stored and deflated entries", () => {
  const files = unzip(makeZip([{ path: "a/x.py", text: "print(1)", deflate: false }, { path: "b.py", text: "y = 2\n".repeat(50), deflate: true }]), 1e6);
  assert.deepEqual(files?.map((f) => [f.path, new TextDecoder().decode(f.data)]), [["a/x.py", "print(1)"], ["b.py", "y = 2\n".repeat(50)]]);
});

test("unzip: over the cap or not a zip is null", () => {
  assert.equal(unzip(makeZip([{ path: "big.py", text: "x".repeat(100), deflate: true }]), 10), null);
  assert.equal(unzip(new Uint8Array([1, 2, 3]), 1e6), null);
});
