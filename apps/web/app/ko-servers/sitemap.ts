import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { CATALOG_TAG, itemPath, sitemapRows } from "@/lib/catalog";
import { localePath } from "@/lib/i18n/config";
import { serverChanged } from "@/lib/in-search";
import { SITE } from "@/lib/site";

// /ko-servers/sitemap.xml: the Korean pages of the servers people know (popularity 20 and up, about 5,100). A file of its own,
// because the main sitemap is close to the 50,000 addresses one file may hold. Koreans search "피그마 mcp 연결", and Google had
// read five Korean server pages by 2026-12-26: neither the sitemap nor a link led to them.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  return (await sitemapRows()).filter((r) => r.type === "mcp" && r.known).map((r) => ({ url: SITE + localePath(itemPath(r.name, r.type), "ko"), lastModified: serverChanged(r.updated) }));
}
