import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { CATALOG_TAG, itemPath, sitemapRows } from "@/lib/catalog";
import { localePath } from "@/lib/i18n/config";
import { pageChanged } from "@/lib/in-search";
import { SITE } from "@/lib/site";

// /ko-servers/sitemap.xml: the Korean pages of the servers people know (popularity 30 and up, about 4,000). A file of its own,
// because the main sitemap is close to the 50,000 addresses one file may hold. Koreans search "피그마 mcp 연결", and Google had
// read five Korean server pages by 2026-12-26: neither the sitemap nor a link led to them.
export default async function sitemap() {
  await connection(); // not while building, as in app/sitemap.ts
  return pages();
}

async function pages(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  return (await sitemapRows()).filter((r) => r.type === "mcp" && r.known).map((r) => ({ url: SITE + localePath(itemPath(r.name, r.type), "ko"), lastModified: pageChanged(r.updated) }));
}
