import { connection } from "next/server";
import { badgeSvg, badgeText } from "@/lib/badge";
import { getItem } from "@/lib/catalog";

// README badge for an item: /badge/io.github.owner/repo. Cached a day at the CDN, so READMEs showing it cost almost nothing.
export async function GET(_: Request, { params }: RouteContext<"/badge/[...name]">) {
  await connection();
  const name = (await params).name.map(decodeURIComponent).join("/");
  const s = name.length <= 300 ? await getItem(name) : undefined;
  return new Response(badgeSvg(badgeText(s && s.status === "active" ? s : null)), {
    headers: {
      "content-type": "image/svg+xml",
      "cache-control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
