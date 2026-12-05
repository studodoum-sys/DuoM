// Languages the site is written in. No imports: used by the proxy, server code and client code alike.
export const LOCALES = ["en", "ko", "ja", "zh"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", ko: "한국어", ja: "日本語", zh: "简体中文" };
// The cookie set by the language picker; the proxy reads it on every page request.
export const LANG_COOKIE = "lang";
// Request header the proxy adds, so server actions (which can't read route params) know the language too.
export const LANG_HEADER = "x-duom-lang";

export const hasLocale = (x: unknown): x is Locale => LOCALES.includes(x as Locale);

// The saved choice if there is one, else the best match in Accept-Language ("ko-KR,ko;q=0.9,en;q=0.8"), else English.
export function pickLocale(cookie: string | undefined, acceptLanguage: string | null): Locale {
  if (hasLocale(cookie)) return cookie;
  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .filter((x) => x.tag && x.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of wanted) {
    const base = tag.split("-")[0];
    if (hasLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

// "{n} of 20" → "3 of 20". Placeholders stay plain text so dictionaries can be sent to client components.
export function fmt(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}
