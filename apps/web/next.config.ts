import path from "node:path";
import type { NextConfig } from "next";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";

// Only this site's scripts and the sign-up check's (Cloudflare Turnstile) run, and a script sends data to this site only.
// shortcut: inline scripts stay allowed, because Next writes its own into cached pages and a nonce would end that caching;
// what strangers write is cleaned before it is shown (app/[lang]/servers/[...name]/readme.tsx).
const CSP = [
  "frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'", "form-action 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  `connect-src 'self'${process.env.NODE_ENV === "development" ? " ws:" : ""}`,
  "frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com",
].join("; ");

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
    const old = { source: "/ko/guides/mcp-recommendations", destination: "/ko/start", permanent: true };
    // Said at the end of our Korean videos (lib/videos.ts), so it leads to the Korean page in every language.
    const video = { source: "/v", destination: "/ko/v", permanent: false };
    return [old, video, ...["", "/:lang(ko|ja|zh)"].flatMap((lang) => [
      { source: `${lang}/servers`, destination: `${lang || "/"}?type=mcp`, permanent: false },
      { source: `${lang}/research`, destination: `${lang}/research/mcp-registry-versions`, permanent: false },
    ])];
  },
  // Pages can't be framed by another site (clickjacking on account and admin buttons). Icons and the API set their own headers.
  async headers() {
    return [
      {
        source: "/((?!icons/|api/|mcp).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: CSP },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // HTTPS only from the first visit on (Vercel adds this itself; Cloud Run does not). Browsers ignore it on http://localhost.
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
        ],
      },
      { source: "/:path(api|mcp)/:rest*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Strict-Transport-Security", value: "max-age=63072000" }] },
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
