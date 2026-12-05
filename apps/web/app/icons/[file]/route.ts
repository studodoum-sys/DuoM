import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { connection } from "next/server";
import { ICON_DIR } from "@/lib/icons";
import { MIME, type ImageType } from "@/lib/image";

// Serves stored icons. Names are content hashes, so they never change: cache forever.
export async function GET(_: Request, { params }: RouteContext<"/icons/[file]">) {
  await connection();
  const { file } = await params;
  const m = file.match(/^[a-f0-9]{64}\.(png|jpg|gif|webp|ico)$/);
  if (!m) return new Response("not found", { status: 404 });
  const body = await readFile(join(ICON_DIR, file)).catch(() => null);
  if (!body) return new Response("not found", { status: 404 });
  return new Response(body, {
    headers: {
      "content-type": MIME[m[1] as ImageType],
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      // Defence in depth: SVGs are converted to PNG before storing, and nothing stored is allowed to run anything.
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
