import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Container builds (Cloud Run, apps/web/Dockerfile) set STANDALONE=1: a self-contained server.js. Vercel builds are unchanged.
  ...(process.env.STANDALONE === "1" && { output: "standalone" as const, outputFileTracingRoot: path.join(import.meta.dirname, "../..") }),
  // Cloud Run's disk is the instance's own memory and the app can't write there: rendered pages stay in the memory cache only.
  ...(process.env.STANDALONE === "1" && { experimental: { isrFlushToDisk: false } }),
  serverExternalPackages: ["@electric-sql/pglite"],
  cacheComponents: true,
  partialPrefetching: true,
  // .data holds the database and stored icons: runtime data, never part of a build trace.
  outputFileTracingExcludes: { "/**": ["./.data/**/*"] },
  // Pages can't be framed by another site (clickjacking on account and admin buttons). Icons and the API set their own headers.
  async headers() {
    return [
      {
        source: "/((?!icons/|api/|mcp).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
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
