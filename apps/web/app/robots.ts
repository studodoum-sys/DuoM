import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { SITE } from "@/lib/site";

// Only the public address is indexed: the *.vercel.app copy (used by the jobs and the CLI) stays out of search results.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host");
  if (host !== new URL(SITE).host) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/mcp", "/account", "/admin", "/sign-in", "/forgot-password"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
