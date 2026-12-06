import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { itemPath, sitemapRows } from "@/lib/catalog";
import { LOCALES, localePath } from "@/lib/i18n/config";
import { SITE } from "@/lib/site";

const PAGES = ["/", "/?type=skill", "/?type=stack", "/?type=rule", "/docs", "/makers", "/terms", "/privacy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // read the catalog when asked, not at build time
  const rows = await sitemapRows();
  return [
    // Pages in every language, each listing the others (hreflang); item pages carry the same links in their <head>.
    ...PAGES.flatMap((p) => {
      const languages = Object.fromEntries(LOCALES.map((l) => [l, SITE + localePath(p, l)]));
      return LOCALES.map((l) => ({ url: SITE + localePath(p, l), alternates: { languages } }));
    }),
    ...rows.map((r) => ({ url: SITE + itemPath(r.name, r.type), lastModified: r.updated })),
  ];
}
