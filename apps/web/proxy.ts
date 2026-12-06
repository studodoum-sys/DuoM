import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, hasLocale, LANG_COOKIE, LANG_HEADER, pickLocale } from "@/lib/i18n/config";

// Every page lives under app/[lang], but addresses stay the same in every language (/docs, not /ko/docs):
// the language comes from the cookie the picker sets, else the browser's Accept-Language, and the request is
// rewritten to /<lang>/... inside the server. /ko/... (and ja, zh) addresses show that language directly.
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const first = pathname.split("/")[1];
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
    res.cookies.set(LANG_COOKIE, first, { path: "/", maxAge: 31536000, sameSite: "lax" });
    return res;
  }
  const lang = pickLocale(req.cookies.get(LANG_COOKIE)?.value, req.headers.get("accept-language"));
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
  matcher: ["/((?!api/|mcp$|mcp/|icons/|_next/|icon\.png$|apple-icon\.png$|duom-[a-z-]+\.png$|favicon\.ico$|robots\.txt$|sitemap\.xml$|llms\.txt$|google[0-9a-f]+\.html$).*)"],
};
