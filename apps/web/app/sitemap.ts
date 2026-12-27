import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { CATALOG_TAG, itemPath, sitemapRows } from "@/lib/catalog";
import { LOCALES, localePath } from "@/lib/i18n/config";
import { pageChanged } from "@/lib/in-search";
import { SITE } from "@/lib/site";
import { GUIDES } from "@/app/[lang]/guides/content";
import { CHANGELOG } from "@/lib/changelog";
import { TOPICS } from "@/lib/topics";

const PAGES = ["/", "/?type=mcp", "/?type=skill", "/?type=stack", "/?type=rule", "/start", "/skills", "/connectors", "/topics", "/checked", ...TOPICS.map((t) => `/topics/${t.slug}`), "/check", "/connect", "/fixed", "/malware", "/compare", "/docs", "/changelog", "/makers", "/submit", "/terms", "/privacy", "/research/mcp-registry-versions", "/research/mcp-server-code", ...CHANGELOG.map((e) => `/changelog/${e.id}`)];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache"; // built once and served from the CDN; jobs refresh it through the catalog tag
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const rows = await sitemapRows();
  return [
    // Pages in every language, each listing the others (hreflang); item pages carry the same links in their <head>.
    ...PAGES.flatMap((p) => {
      const languages = Object.fromEntries(LOCALES.map((l) => [l, SITE + localePath(p, l)]));
      return LOCALES.map((l) => ({ url: SITE + localePath(p, l), alternates: { languages } }));
    }),
    // Korean-only guides: no other languages to list.
    ...["", ...GUIDES.map((g) => `/${g.slug}`)].map((p) => ({ url: `${SITE}/ko/guides${p}` })),
    ...rows.map((r) => ({ url: SITE + itemPath(r.name, r.type), lastModified: r.type === "mcp" || r.type === "skill" ? pageChanged(r.updated) : r.updated })),
  ];
}
