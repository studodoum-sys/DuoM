import path from "node:path";
import type { NextConfig } from "next";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";

const nextConfig: NextConfig = {
  // Container builds (Cloud Run, apps/web/Dockerfile) set STANDALONE=1: a self-contained server.js. Vercel builds are unchanged.
  ...(process.env.STANDALONE === "1" && { output: "standalone" as const, outputFileTracingRoot: path.join(import.meta.dirname, "../..") }),
  // Cloud Run's disk is the instance's own memory and the app can't write there: rendered pages stay in the memory cache only.
  ...(process.env.STANDALONE === "1" && { experimental: { isrFlushToDisk: false } }),
  serverExternalPackages: ["@electric-sql/pglite"],
  cacheComponents: true,
  poweredByHeader: false,
  // Googlebot too gets the title and canonical link in <head>: Next streams them into <body> for it, where Google ignores a
  // canonical (3,499 pages "duplicate without user-selected canonical" in Search Console, 2026-12-17).
  htmlLimitedBots: new RegExp(`Googlebot|${HTML_LIMITED_BOT_UA_RE.source}`, "i"),
  partialPrefetching: true,
  // .data holds the database and stored icons: runtime data, never part of a build trace.
  outputFileTracingExcludes: { "/**": ["./.data/**/*"] },
  // Addresses people type or cut short: a list exists for both, the page itself does not.
  async redirects() {
    return ["", "/:lang(ko|ja|zh)"].flatMap((lang) => [
      { source: `${lang}/servers`, destination: `${lang || "/"}?type=mcp`, permanent: false },
      { source: `${lang}/research`, destination: `${lang}/research/mcp-registry-versions`, permanent: false },
    ]);
  },
  // Pages can't be framed by another site (clickjacking on account and admin buttons). Icons and the API set their own headers.
  async headers() {
    return [
      {
        source: "/((?!icons/|api/|mcp).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // HTTPS only from the first visit on (Vercel adds this itself; Cloud Run does not). Browsers ignore it on http://localhost.
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
