import { connection } from "next/server";
import { getFile } from "@/lib/file-store";
import { MIME, type ImageType } from "@/lib/image";

// Serves stored icons (lib/file-store.ts: the files table in production, .data/icons locally). Names are content hashes, or
// random for people's own pictures (lib/picture.ts), so what is behind one never changes: cache forever, at the CDN too (s-maxage), so each icon is fetched from storage about once.
export async function GET(_: Request, { params }: RouteContext<"/icons/[file]">) {
  await connection();
  const { file } = await params;
  const m = file.match(/^(?:[a-f0-9]{64}|avatar-[a-f0-9]{32})\.(png|jpg|gif|webp|ico)$/);
  if (!m) return new Response("not found", { status: 404 });
  const body = await getFile(file).catch(() => null);
  if (!body) return new Response("not found", { status: 404 });
  return new Response(body, {
    headers: {
      "content-type": MIME[m[1] as ImageType],
      "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "x-content-type-options": "nosniff",
      // Defence in depth: SVGs are converted to PNG before storing, and nothing stored is allowed to run anything.
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
