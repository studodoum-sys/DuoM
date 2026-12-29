import { NextResponse, type NextRequest } from "next/server";
import { BOT } from "@/lib/bot";
import { clientIp } from "@/lib/client-ip";
import { tooManyPages, tooManySearches } from "@/lib/limit";
import { DEFAULT_LOCALE, hasLocale, LANG_COOKIE, LANG_HEADER, localePath, pickLocale } from "@/lib/i18n/config";

// Every page lives under app/[lang]. English is at the plain address (/docs); Korean, Japanese and Chinese at their own
// (/ko/docs). A plain address sends a reader of another language (the picker's cookie, else the browser's
// Accept-Language) to that language's address; English is rewritten to /en/... inside the server.
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const [, first, second] = pathname.split("/");
  const ua = req.headers.get("user-agent") ?? "";
  const dest = req.headers.get("sec-fetch-dest");
  const inApp = dest !== null && dest !== "document"; // a click or prefetch inside the site, not a page load
  // Whole pages only: clicks and link prefetches inside the site are the browser's own fetches ("empty").
  const section = hasLocale(first) ? second : first;
  const readsMuch = section === "servers" || section === "skill" || (section === "compare" && req.nextUrl.searchParams.has("package"));
  if (readsMuch && (dest === null || dest === "document") && tooManyPages(ua, dest, clientIp(req.headers), !req.headers.has("referer")))
    return new NextResponse("Too many pages opened from here in the last hour. Please try again later.\n지난 한 시간 동안 페이지를 너무 많이 열었어요. 잠시 뒤 다시 시도해 주세요.\n\nFor bulk access use the API: https://duom.cloud/docs", { status: 429, headers: { "Retry-After": "3600", "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  if ((req.method === "POST" || req.nextUrl.searchParams.has("q")) && tooManySearches(clientIp(req.headers)))
    return new NextResponse("Too many searches from here in the last minute. Please try again in a minute.\n지난 1분 동안 검색을 너무 많이 했어요. 1분 뒤 다시 시도해 주세요.", { status: 429, headers: { "Retry-After": "60", "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  // robots.txt keeps crawlers off the Japanese and Chinese server pages (~100,000 renders); this turns away the ones
  // that ignore it before any page work is done.
  if ((first === "ja" || first === "zh") && second === "servers" && BOT.test(ua))
    return new NextResponse(null, { status: 403, headers: { "X-Robots-Tag": "noindex" } });
  if (hasLocale(first)) {
    // /ko/..., /ja/..., /zh/...: that language at its own address (the one search engines index). /en/... has no page of
    // its own: English is the plain address. Either way the choice is remembered for plain addresses.
    let res: NextResponse;
    if (first === DEFAULT_LOCALE) {
      const url = new URL(pathname.slice(first.length + 1) || "/", req.url);
      url.search = search;
      res = NextResponse.redirect(url);
    } else {
      const headers = new Headers(req.headers);
      headers.set(LANG_HEADER, first);
      res = NextResponse.next({ request: { headers } });
    }
    // Not for crawlers: a Set-Cookie keeps Cloudflare from caching the page they asked for. Not for link prefetches either: one still on its way
    // when the reader picked English set the language back to Korean (6 of 8 times right after a page opened).
    if (!BOT.test(ua) && !inApp) res.cookies.set(LANG_COOKIE, first, { path: "/", maxAge: 31536000, sameSite: "lax" });
    return res;
  }
  const lang = pickLocale(req.cookies.get(LANG_COOKIE)?.value, req.headers.get("accept-language"));
  // Someone who reads Korean, Japanese or Chinese goes to that language's own address. Only page loads (GET/HEAD):
  // a form post must reach its page. Crawlers send no cookie or language, so they stay on English.
  // A click inside the site (links, tabs, filters, prefetches: the browser's fetch, not a page load) is served in place
  // instead: a redirect there cost every Korean, Japanese and Chinese reader an extra round trip per click and broke
  // link prefetching. Next hides its own RSC header from the proxy, so the browser's Sec-Fetch-Dest tells them apart.
  if (lang !== DEFAULT_LOCALE && (req.method === "GET" || req.method === "HEAD") && !inApp) {
    const url = new URL(localePath(pathname, lang), req.url);
    url.search = search;
    const res = NextResponse.redirect(url);
    res.headers.set("Vary", "Cookie, Accept-Language");
    return res;
  }
  const url = req.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  const headers = new Headers(req.headers);
  headers.set(LANG_HEADER, lang);
  const res = NextResponse.rewrite(url, { request: { headers } });
  // One address, several languages: caches must key on what picked the language.
  res.headers.set("Vary", "Cookie, Accept-Language");
  return res;
}

export const config = {
  // Pages only: not API routes, the remote MCP endpoint, stored icons, build files or static files at the root.
  matcher: ["/((?!api/|mcp$|mcp/|icons/|shots/|clients/|badge/|advisory/|_next/|icon\.png$|apple-icon\.png$|duom-[a-z0-9-]+\.png$|duom-[a-z0-9-]+\.jpg$|favicon\.ico$|robots\.txt$|sitemap\.xml$|ko-servers/sitemap\.xml$|llms\.txt$|checked\.md$|google[0-9a-f]+\.html$|naver[0-9a-f]+\.html$|[0-9a-f]{32}\.txt$|\.well-known/).*)"],
};
