import { sniff } from "./image.ts";

const MAX_CHARS = 400_000; // the browser sends a 256px image (app/shrink-image.ts), far below this

// The picture a maker chose on /submit, sent as a data URL. PNG, JPEG and WebP only, judged by the bytes and not by
// what the URL says: SVG can carry script.
export function parseIcon(v: string) {
  const m = v.length <= MAX_CHARS && v.match(/^data:image\/(?:png|jpeg|webp);base64,([a-z0-9+/]+=*)$/i);
  if (!m) return null;
  const body = new Uint8Array(Buffer.from(m[1], "base64"));
  const type = sniff(body);
  return type === "png" || type === "jpg" || type === "webp" ? { body, type } : null;
}
export const ICON_CHARS = MAX_CHARS + 1; // one more than allowed, so a longer one is refused instead of cut
