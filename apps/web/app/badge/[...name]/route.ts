import { decodeSegment } from "@/lib/segment";
import { connection } from "next/server";
import { badgeSvg, badgeText } from "@/lib/badge";
import { badgeOf } from "@/lib/catalog";

// README badge for an item: /badge/io.github.owner/repo. Cached a day at the CDN, so READMEs showing it cost almost nothing.
export async function GET(_: Request, { params }: RouteContext<"/badge/[...name]">) {
  await connection();
  const name = (await params).name.map(decodeSegment).join("/");
  const item = name.length <= 300 ? await badgeOf(name) : null;
  return new Response(badgeSvg(badgeText(item)), {
    headers: {
      "content-type": "image/svg+xml",
      // Not checked or not listed yet changes within minutes (a server just added): never kept for a day.
      "cache-control": item && !item.pending ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400" : "public, max-age=60, s-maxage=300",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
