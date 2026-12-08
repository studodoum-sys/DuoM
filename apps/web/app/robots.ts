import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { SITE } from "@/lib/site";

const AI_BOTS = [
  "GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-User", "Claude-SearchBot", "anthropic-ai", "CCBot",
  "Google-Extended", "Applebot-Extended", "PerplexityBot", "Perplexity-User", "Bytespider", "Amazonbot", "meta-externalagent",
  "FacebookBot", "cohere-ai", "Diffbot", "Omgilibot", "ImagesiftBot", "Timpibot", "YouBot", "DuckAssistBot", "MistralAI-User",
];

// Only the public address is indexed: the *.vercel.app copy (used by the jobs and the CLI) stays out of search results.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host");
  if (host !== new URL(SITE).host) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/mcp", "/account", "/admin", "/sign-in", "/sign-up", "/forgot-password"] },
      // AI training and AI search crawlers bring no visitors yet and cost CPU on every page: kept out. Search engines stay.
      { userAgent: AI_BOTS, disallow: "/" },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
