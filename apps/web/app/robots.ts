import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { SITE } from "@/lib/site";

// Google (Google-Extended) and Anthropic (ClaudeBot, Claude-User, Claude-SearchBot) are let in on purpose: the owner wants
// their assistants to know DuoM and point people to it.
const AI_BOTS = [
  "GPTBot", "ChatGPT-User", "OAI-SearchBot", "anthropic-ai", "CCBot", "Applebot-Extended", "PerplexityBot", "Perplexity-User", "Bytespider", "Amazonbot", "meta-externalagent",
  "FacebookBot", "cohere-ai", "Diffbot", "Omgilibot", "ImagesiftBot", "Timpibot", "YouBot", "DuckAssistBot", "MistralAI-User",
];
// SEO tools: crawl every page for their own reports and send no visitors.
const SEO_BOTS = ["AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "PetalBot", "BLEXBot", "DataForSeoBot", "serpstatbot", "SeekportBot", "barkrowler"];

// Only the public address is indexed: the *.vercel.app copy (used by the jobs and the CLI) stays out of search results.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host");
  if (host !== new URL(SITE).host) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/advisory/", "/mcp", "/account", "/admin", "/sign-in", "/sign-up", "/forgot-password", "/ja/servers/", "/zh/servers/"] },
      // Kept out: other AI crawlers (no visitors yet) and SEO tools; both cost CPU on every page.
      { userAgent: [...AI_BOTS, ...SEO_BOTS], disallow: "/" },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
