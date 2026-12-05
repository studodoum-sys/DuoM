// Image checks by content, not by file name or Content-Type (both come from strangers).

export type ImageType = "png" | "jpg" | "gif" | "webp" | "ico" | "svg";

export function sniff(b: Uint8Array): ImageType | null {
  const at = (i: number, ...xs: number[]) => xs.every((x, k) => b[i + k] === x);
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return "png";
  if (at(0, 0xff, 0xd8, 0xff)) return "jpg";
  if (at(0, 0x47, 0x49, 0x46, 0x38)) return "gif";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "webp";
  if (at(0, 0, 0, 1, 0)) return "ico";
  const head = new TextDecoder().decode(b.slice(0, 512)).trimStart().toLowerCase();
  if ((head.startsWith("<svg") || head.startsWith("<?xml")) && head.includes("<svg")) return "svg";
  return null;
}

// Width in pixels where the header says it cheaply; null when unknown (jpg, webp, svg).
export function width(b: Uint8Array, t: ImageType): number | null {
  if (t === "png") return (b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19];
  if (t === "gif") return b[6] | (b[7] << 8);
  if (t === "ico") {
    const n = b[4] | (b[5] << 8);
    let max = 0;
    for (let i = 0; i < n && 6 + i * 16 < b.length; i++) max = Math.max(max, b[6 + i * 16] || 256); // 0 means 256
    return max;
  }
  return null;
}

export const MIME: Record<ImageType, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  ico: "image/x-icon",
  svg: "image/svg+xml",
};

// Icons smaller than this turn into a blur at list size, which is worse than a clean letter tile.
export const MIN_WIDTH = 32;
export const usable = (b: Uint8Array) => {
  const t = sniff(b);
  if (!t) return null;
  const w = width(b, t);
  return w !== null && w < MIN_WIDTH ? null : t;
};
