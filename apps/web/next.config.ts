import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
