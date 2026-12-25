// shortcut: in-memory fixed window per process; move to Upstash Redis (plan §4) before running more than one instance
const windows = new Map<string, { start: number; n: number }>();

export function hit(id: string, limit: number, windowMs = 60_000) {
  const now = Date.now();
  const w = windows.get(id);
  if (!w || now - w.start >= windowMs) {
    if (windows.size > 50_000) windows.clear();
    windows.set(id, { start: now, n: 1 });
    return true;
  }
  return ++w.n <= limit;
}

// Searches and form posts always reach the database (about 0.3 s each), so one address gets two a second.
export const tooManySearches = (ip: string) => !hit(`search:${ip}`, 120);

// Programs that walk the server pages one by one kept both free databases awake (2026-12-16: ~30 pages a minute under a
// two-year-old Chrome's name, and as many from a crawler nobody here asked for). 100 an hour is far above what a person
// opens. Search engines and Claude are never limited: being found there is what the pages are for.
const PAGES_PER_HOUR = 100;
const WELCOME = /googlebot|googleother|google-|bingbot|yandexbot|yeti|daum|duckduckbot|applebot|claude/i;
export function tooManyPages(ua: string, dest: string | null, ip: string) {
  if (WELCOME.test(ua)) return false;
  // A crawler or script that says its name: one count per name, whatever addresses it uses (link previews keep their own).
  const named = /compatible;|bot|crawl|spider|\+https?:/i.test(ua) || !ua.startsWith("Mozilla/");
  // Every real Chrome sends Sec-Fetch-Dest: a "Chrome" without it is a program, and all of those share one count.
  const fake = dest === null && /\bChrome\//.test(ua);
  return !hit(named ? `pages:ua:${ua.slice(0, 200)}` : fake ? "pages:programs" : `pages:${ip}`, PAGES_PER_HOUR, 3_600_000);
}
