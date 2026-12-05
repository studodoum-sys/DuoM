// Where a server's icon can come from. Pure, so it is tested without network.
import type { ServerJson } from "./install-config.ts";

// <link rel="apple-touch-icon"> first (usually 180px), then the largest declared icon, then /favicon.ico.
export function faviconCandidates(html: string, base: string) {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, "i"))?.[1];
  const found = links
    .map((tag) => ({ rel: (attr(tag, "rel") ?? "").toLowerCase(), href: attr(tag, "href"), size: Number(attr(tag, "sizes")?.split("x")[0]) || 0 }))
    .filter((l) => l.href && /(^|\s)(icon|apple-touch-icon)(\s|$)/.test(l.rel) && !l.rel.includes("mask"))
    .sort((a, b) => Number(b.rel.includes("apple")) - Number(a.rel.includes("apple")) || b.size - a.size)
    .map((l) => {
      try {
        return new URL(l.href!, base).toString();
      } catch {
        return null;
      }
    })
    .filter((u): u is string => !!u);
  return [...found, new URL("/favicon.ico", base).toString()];
}

// Where to look, best first. Domain namespaces (ai.ankimcp → ankimcp.ai) were DNS-verified by the registry.
export function iconSources(s: ServerJson & { icons?: { src?: string }[] }, websiteUrl: string | null) {
  const ns = s.name.split("/")[0];
  const login = ns.match(/^io\.github\.(.+)$/i)?.[1];
  const sites = [websiteUrl, login ? null : `https://${ns.split(".").reverse().join(".")}`].filter((u): u is string => !!u?.startsWith("https://"));
  return {
    registry: (s.icons ?? []).map((i) => i.src).filter((u): u is string => !!u?.startsWith("https://")),
    sites: [...new Set(sites.map((u) => new URL(u).origin))],
    githubLogin: login ?? null,
    // Owner of the declared GitHub repo. Self-declared, so it comes after the verified domain's own favicon.
    repoOwner: (s.repository?.url ?? "").match(/^https:\/\/github\.com\/([\w.-]+)\//i)?.[1] ?? null,
  };
}
