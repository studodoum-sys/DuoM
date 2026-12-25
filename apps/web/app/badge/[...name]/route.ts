import { decodeSegment } from "@/lib/segment";
import { connection } from "next/server";
import { badgeSvg, badgeText } from "@/lib/badge";
import { getItem } from "@/lib/catalog";

// README badge for an item: /badge/io.github.owner/repo. Cached a day at the CDN, so READMEs showing it cost almost nothing.
export async function GET(_: Request, { params }: RouteContext<"/badge/[...name]">) {
  await connection();
  const name = (await params).name.map(decodeSegment).join("/");
  const s = name.length <= 300 ? await getItem(name) : undefined;
  const live = s && s.status === "active" ? s : null;
  // An MCP server whose package code was not read for its current version yet (remote-only servers have none to read).
  const pending = !!live && live.type === "mcp" && !live.kinds.every((k) => k === "remote") && live.codeCheckedVersion !== live.version;
  const item = live && { signalCount: live.signalCount, signalLevel: live.signalLevel, infoCount: live.signals.length - live.signalCount, pending, unread: live.type === "mcp" && !live.codeRead };
  return new Response(badgeSvg(badgeText(item)), {
    headers: {
      "content-type": "image/svg+xml",
      // Not checked or not listed yet changes within minutes (a server just added): never kept for a day.
      "cache-control": item && !pending ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400" : "public, max-age=60, s-maxage=300",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
