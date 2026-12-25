// Minimal reader for GitHub source archives (codeload .tar.gz): regular files, pax/GNU long names,
// and the pax global "comment" that holds the commit id. Not a general tar implementation.
import { gunzipSync } from "node:zlib";

export type TarFile = { path: string; data: Uint8Array; mtime: number };

const str = (b: Uint8Array, start: number, len: number) => {
  const s = new TextDecoder().decode(b.subarray(start, start + len));
  const nul = s.indexOf("\0");
  return nul === -1 ? s : s.slice(0, nul);
};
const octal = (b: Uint8Array, start: number, len: number) => parseInt(str(b, start, len).trim() || "0", 8);

// "len key=value\n" records.
function pax(data: Uint8Array) {
  const out: Record<string, string> = {};
  for (const line of new TextDecoder().decode(data).split("\n")) {
    const m = line.match(/^\d+ ([^=]+)=(.*)$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

export function untar(gz: Uint8Array, maxBytes = 200 * 1024 * 1024) {
  const b = gunzipSync(gz, { maxOutputLength: maxBytes });
  const files: TarFile[] = [];
  let commit: string | null = null;
  let nextPath: string | null = null;
  for (let off = 0; off + 512 <= b.length; ) {
    const h = b.subarray(off, off + 512);
    if (h.every((x) => x === 0)) break;
    const size = octal(h, 124, 12);
    // "-1000" is a number too: it moved the reader back to this same header, for ever.
    if (!(size >= 0)) throw new Error("bad file size in the archive");
    const type = String.fromCharCode(h[156] || 48);
    const data = b.subarray(off + 512, off + 512 + size);
    off += 512 + Math.ceil(size / 512) * 512;
    if (type === "g") commit = pax(data).comment ?? commit;
    else if (type === "x") nextPath = pax(data).path ?? null;
    else if (type === "L") nextPath = str(data, 0, data.length);
    else {
      const prefix = str(h, 345, 155);
      const path = nextPath ?? (prefix ? `${prefix}/${str(h, 0, 100)}` : str(h, 0, 100));
      nextPath = null;
      if (type === "0") files.push({ path, data, mtime: octal(h, 136, 12) * 1000 });
    }
  }
  return { files, commit };
}
