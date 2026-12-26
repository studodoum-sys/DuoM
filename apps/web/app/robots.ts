import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { SITE } from "@/lib/site";

// The assistants people ask are let in on purpose, for answers and for training (Google, Claude, ChatGPT, Perplexity, Apple,
// DuckDuckGo, Mistral, You.com): the owner wants them to know DuoM and point people to it. Kept out: crawlers that collect
// pages for data sets and send nobody.
const DATA_BOTS = ["CCBot", "Bytespider", "Amazonbot", "meta-externalagent", "FacebookBot", "cohere-ai", "Diffbot", "Omgilibot", "ImagesiftBot", "Timpibot"];
// SEO tools: crawl every page for their own reports and send no visitors.
const SEO_BOTS = ["AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "PetalBot", "BLEXBot", "DataForSeoBot", "serpstatbot", "SeekportBot", "barkrowler"];

// Only the public address is indexed: the *.vercel.app copy (used by the jobs and the CLI) stays out of search results.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host");
  if (host !== new URL(SITE).host) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/advisory/", "/mcp", "/account", "/admin", "/sign-in", "/sign-up", "/forgot-password", "/ja/servers/", "/zh/servers/"] },
      // Both cost CPU on every page.
      { userAgent: [...DATA_BOTS, ...SEO_BOTS], disallow: "/" },
    ],
    sitemap: [`${SITE}/sitemap.xml`, `${SITE}/ko-servers/sitemap.xml`],
  };
}
