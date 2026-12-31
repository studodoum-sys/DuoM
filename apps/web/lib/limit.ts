// shortcut: in-memory fixed window per process; move to Upstash Redis (plan §4) before running more than one instance
const windows = new Map<string, { end: number; n: number }>();
let sweepAt = 0;
export const counting = () => windows.size;

// The privacy policy promises that an address stays in memory for an hour at most: count one for longer than that under
// dayId (lib/client-ip.ts), never under the address itself.
export function hit(id: string, limit: number, windowMs = 60_000) {
  const now = Date.now();
  // Finished counts go, else an address stayed here until the server restarted.
  if (now >= sweepAt) {
    sweepAt = now + 60_000;
    for (const [key, w] of windows) if (now >= w.end) windows.delete(key);
  }
  const w = windows.get(id);
  if (!w || now >= w.end) {
    windows.delete(id);
    // Full: the one unused for longest goes. Emptying all of them let anyone reset every limit by filling it.
    for (const oldest of windows.keys()) {
      if (windows.size < 50_000) break;
      windows.delete(oldest);
    }
    windows.set(id, { end: now + windowMs, n: 1 });
    return true;
  }
  windows.delete(id);
  windows.set(id, w);
  return ++w.n <= limit;
}

// Searches and form posts always reach the database (about 0.3 s each), so one address gets two a second.
export const tooManySearches = (ip: string) => !hit(`search:${ip}`, 120);

// Programs that walk the server pages one by one kept both free databases awake (2026-12-16: ~30 pages a minute under a
// two-year-old Chrome's name, and as many from a crawler nobody here asked for). 100 an hour is far above what a person
// opens. Search engines and the assistants that link to pages (Claude, ChatGPT, Perplexity) are never limited: being found
// there is what the pages are for. GPTBot only collects for training, so it keeps the limit.
const PAGES_PER_HOUR = 100;
// Pages a browser opened without following a link, from one provider's network (65,536 IPv4 addresses): on 2026-12-29 three such
// networks read 900 an hour from 500 addresses. Whoever comes by a link, from a search or another site, is not counted here.
const DIRECT_PER_HOUR = 60;
const WELCOME = /googlebot|googleother|google-|bingbot|yandexbot|yeti|daum|duckduckbot|applebot|claude|oai-searchbot|chatgpt-user|perplexity/i;
// Welcome too, but on 2026-12-30 it read 22,000 server pages a day, more than a third of all, and the free database may send
// 5 GB a month. This is still 7,200 a day. Perplexity-User, which opens a page for someone's question, has no limit.
const PERPLEXITY_PER_HOUR = 300;
// These five read about 14,000 server and skill pages a day (2026-12-31, from three samples of 20 minutes), close to a third of all.
// Two running copies of this site count apart, so 20 an hour is up to 960 pages a day for each.
const HEAVY = /elevenlabscrawler|meta-webindexer|reflectionbot|keenablebot|riverbot/i;
const HEAVY_PER_HOUR = 20;
export function tooManyPages(ua: string, dest: string | null, ip: string, direct = false) {
  if (/perplexitybot/i.test(ua)) return !hit("pages:perplexitybot", PERPLEXITY_PER_HOUR, 3_600_000);
  const heavy = HEAVY.exec(ua)?.[0].toLowerCase();
  if (heavy) return !hit(`pages:${heavy}`, HEAVY_PER_HOUR, 3_600_000);
  if (WELCOME.test(ua)) return false;
  // A crawler or script that says its name: one count per name, whatever addresses it uses (link previews keep their own).
  const named = /compatible;|bot|crawl|spider|\+https?:/i.test(ua) || !ua.startsWith("Mozilla/");
  // Every real Chrome sends Sec-Fetch-Dest: a "Chrome" without it is a program, and all of those share one count.
  const fake = dest === null && /\bChrome\//.test(ua);
  // The address counts as well: a program that made up a new name for every page was never stopped. All 256 neighbours
  // of an IPv4 address share the count: on 2026-12-27 one copier read 43 pages a minute, as a perfect Chrome, from 280
  // addresses in 5 such networks, each below 50 an hour. That was most of what the free database may send.
  if (!fake && !hit(`pages:${ip.replace(/^(\d+\.\d+\.\d+)\.\d+$/, "$1")}`, PAGES_PER_HOUR, 3_600_000)) return true;
  const wide = /^\d+\.\d+(?=\.\d+\.\d+$)/.exec(ip)?.[0];
  if (!named && !fake && direct && wide && !hit(`pages:wide:${wide}`, DIRECT_PER_HOUR, 3_600_000)) return true;
  return (named || fake) && !hit(named ? `pages:ua:${ua.slice(0, 200)}` : "pages:programs", PAGES_PER_HOUR, 3_600_000);
}
