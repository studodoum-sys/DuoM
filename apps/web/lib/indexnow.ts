// Tells Bing, Naver, Yandex and the others in IndexNow which pages changed (https://www.indexnow.org/documentation).
// Bing read 3 to 7 server pages a day on its own (December 2026). Google does not take part: it reads the sitemap.
// The key is public on purpose: the file public/<key>.txt shows that the sender owns the site.
export const KEY = "2e5f9a08b9e9c9aa1920e82bd4338385";
const MOST = 10_000; // addresses in one request

// The addresses of a sitemap that changed in the last `days` days, in requests of at most `most`. Without `days`: all of them.
export function batches(xml: string, days?: number, now = Date.now(), most = MOST) {
  const urls = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].flatMap(([, loc, rest]) => {
    if (!loc) return [];
    const at = Date.parse(/<lastmod>([^<]+)/.exec(rest ?? "")?.[1] ?? "");
    return days === undefined || now - at < days * 864e5 ? [loc.replaceAll("&amp;", "&")] : [];
  });
  return Array.from({ length: Math.ceil(urls.length / most) }, (_, i) => urls.slice(i * most, (i + 1) * most));
}
