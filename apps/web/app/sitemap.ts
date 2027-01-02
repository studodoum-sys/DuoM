import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { CATALOG_TAG, itemPath, sitemapRows } from "@/lib/catalog";
import { LOCALES, localePath } from "@/lib/i18n/config";
import { pageChanged } from "@/lib/in-search";
import { guideDay } from "@/lib/indexnow";
import { SITE } from "@/lib/site";
import { GUIDES } from "@/app/[lang]/guides/content";
import { EN_GUIDES } from "@/app/[lang]/guides/en";
import { ERROR_GUIDES } from "@/app/[lang]/errors/content";
import { CHANGELOG } from "@/lib/changelog";
import { TOPICS } from "@/lib/topics";

const PAGES = ["/", "/?type=mcp", "/?type=skill", "/?type=stack", "/?type=rule", "/start", "/skills", "/connectors", "/topics", "/checked", ...TOPICS.map((t) => `/topics/${t.slug}`), "/check", "/errors", ...ERROR_GUIDES.map((g) => `/errors/${g.slug}`), "/connect", "/fixed", "/malware", "/compare", "/docs", "/changelog", "/makers", "/submit", "/terms", "/privacy", "/research/mcp-registry-versions", "/research/mcp-server-code", "/research/mcp-security-advisories", "/research/official-mcp-servers", ...CHANGELOG.map((e) => `/changelog/${e.id}`)];

// Never while building: a build has no R2, so each deploy read the 49,000 rows (4 MB) from the database instead of the nightly file.
export default async function sitemap() {
  await connection();
  return pages();
}

async function pages(): Promise<MetadataRoute.Sitemap> {
  "use cache"; // jobs refresh it through the catalog tag
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  const rows = await sitemapRows();
  return [
    // Pages in every language, each listing the others (hreflang); item pages carry the same links in their <head>.
    ...PAGES.flatMap((p) => {
      const languages = Object.fromEntries(LOCALES.map((l) => [l, SITE + localePath(p, l)]));
      return LOCALES.map((l) => ({ url: SITE + localePath(p, l), alternates: { languages } }));
    }),
    // Guides are written in Korean and English; a page's <head> names the other language where there is one.
    { url: `${SITE}/ko/guides` },
    { url: `${SITE}/guides` },
    ...GUIDES.map((g) => ({ url: `${SITE}/ko/guides/${g.slug}`, lastModified: guideDay(g.updated) })),
    ...EN_GUIDES.map((g) => ({ url: `${SITE}/guides/${g.slug}`, lastModified: guideDay(g.updated) })),
    { url: `${SITE}/ko/v` },
    ...rows.map((r) => ({ url: SITE + itemPath(r.name, r.type), lastModified: r.type === "mcp" || r.type === "skill" ? pageChanged(r.updated) : r.updated })),
  ];
}
