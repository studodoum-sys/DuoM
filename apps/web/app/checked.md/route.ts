import { connection } from "next/server";
import { CHECKED_MAX, checkedServers, itemPath } from "@/lib/catalog";
import { CATEGORY_LABEL } from "@/lib/categories";
import { SITE } from "@/lib/site";

// The /checked list as Markdown, for an awesome-list README.
export async function GET() {
  await connection();
  const groups = await checkedServers();
  const line = (s: string) => s.replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();
  const body = [
    "# DuoM checked MCP servers",
    "",
    `The most popular MCP servers in each category with no risk signals (known vulnerabilities in the package and its direct dependencies included), package code that DuoM downloaded and read, direct dependencies looked up, and an MCP Registry version that is the newest release on npm or PyPI. Up to ${CHECKED_MAX} per category, one per maker. Rebuilt daily from ${SITE}/checked.`,
    "",
    "Notes don't count as signals, so a badge here can still say \"info\", for example when a vulnerability is fixed only in a newer major version.",
    "",
    "Not a safety guarantee: read a server's page before you install it.",
    "",
    ...groups.flatMap((g) => [
      `## ${CATEGORY_LABEL[g.category] ?? g.category}`,
      "",
      ...g.servers.map((s) => `- [${line(s.title)}](${SITE}${itemPath(s.name, "mcp")}) \`${s.version}\` - ${line(s.description ?? "")}`),
      "",
    ]),
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
