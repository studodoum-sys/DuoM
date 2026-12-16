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

// Programs that walk the server pages one by one kept both free databases awake (2026-12-16: ~30 pages a minute under a
// two-year-old Chrome's name). Counted per address; far above what a person opens in an hour. Every Chrome sends
// Sec-Fetch-Dest, so a "Chrome" without it, or a script's own name, is a program: those share one count, whatever address
// they come from. Crawlers that say who they are ("compatible; GoogleOther") are counted per address like people.
// Search engines (lib/bot.ts) are let through before this.
const PAGES_PER_HOUR = 100;
export function tooManyPages(ua: string, dest: string | null, ip: string) {
  const program = dest === null && !ua.includes("compatible;") && (/\bChrome\//.test(ua) || !ua.startsWith("Mozilla/"));
  return !hit(program ? "pages:programs" : `pages:${ip}`, PAGES_PER_HOUR, 3_600_000);
}
