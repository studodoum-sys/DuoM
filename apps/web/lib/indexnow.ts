// Tells Bing, Naver, Yandex and the others in IndexNow which pages changed (https://www.indexnow.org/documentation).
// Bing read 3 to 7 server pages a day on its own (December 2026). Google does not take part: it reads the sitemap.
// The key is public on purpose: the file public/<key>.txt shows that the sender owns the site.
export const KEY = "2e5f9a08b9e9c9aa1920e82bd4338385";
// "2026년 12월 31일" or "December 31, 2026" as a date: midnight in Korea. The guides carry it, and without a date in the sitemap nobody hears of a new guide.
export function guideDay(text: string) {
  const [, y, m, d] = /^(\d{4})년 (\d{1,2})월 (\d{1,2})일$/.exec(text) ?? [];
  const at = y && m && d ? new Date(`${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}T00:00:00+09:00`) : new Date(`${text} 00:00 GMT+0900`);
  return Number.isNaN(at.getTime()) ? undefined : at;
}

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
