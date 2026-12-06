import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { sitemapRows } from "@/lib/catalog";
import { itemHref } from "@/lib/catalog-params";
import { SITE } from "@/lib/site";

const PAGES = ["/", "/?type=skill", "/?type=stack", "/?type=rule", "/docs", "/makers", "/terms", "/privacy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // read the catalog when asked, not at build time
  const rows = await sitemapRows();
  return [
    ...PAGES.map((p) => ({ url: SITE + p })),
    ...rows.map((r) => ({ url: SITE + itemHref(r.name, r.type).split("/").map(encodeURIComponent).join("/"), lastModified: r.updated })),
  ];
}
