import { clientIp, fromAnthropic } from "./client-ip";
import { verifyKey } from "./api-keys";

// shortcut: in-memory fixed window per process; move to Upstash Redis (plan §4) before running more than one instance
const windows = new Map<string, { start: number; n: number }>();
const LIMITS = { anon: 30, key: 300, anthropic: 120 }; // requests per minute (plan §5 draft: anonymous 30/min)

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

const json = (body: unknown, status: number, extra?: HeadersInit) =>
  Response.json(body, { status, headers: { "access-control-allow-origin": "*", ...extra } });

// Anonymous calls are allowed at a lower rate; a presented key must be valid.
export async function guard(req: Request): Promise<Response | { userId: string | null }> {
  const auth = req.headers.get("authorization");
  const ip = clientIp(req.headers);
  if (auth) {
    // Counted before the key lookup: made-up keys must not buy unlimited database reads.
    if (!hit(`kip:${ip}`, LIMITS.key)) return json({ error: "rate_limited" }, 429, { "retry-after": "60" });
    const row = await verifyKey(auth.replace(/^Bearer\s+/i, ""));
    if (!row) return json({ error: "invalid_api_key" }, 401);
    if (!hit(`k:${row.id}`, LIMITS.key)) return json({ error: "rate_limited" }, 429, { "retry-after": "60" });
    return { userId: row.userId };
  }
  // Claude connector calls share Anthropic's few addresses, so they get one larger pool.
  if (!hit(`ip:${ip}`, fromAnthropic(ip) ? LIMITS.anthropic : LIMITS.anon)) return json({ error: "rate_limited", hint: "Send an API key for a higher limit." }, 429, { "retry-after": "60" });
  return { userId: null };
}

export const ok = (body: unknown) => json(body, 200);
// Installing skills and rules needs no key up to this many a day per address: enough to try stacks, too few to copy the catalog.
// shortcut: counted in memory like the limits above, so a restart starts over; move with them.
const DAILY_INSTALLS = 50;
export const overDailyInstalls = (ip: string) =>
  hit(`day:${ip}`, DAILY_INSTALLS, 86_400_000)
    ? null
    : json({ error: "daily_limit", message: `${DAILY_INSTALLS} skills and rules a day without an API key. Try again tomorrow, or get a free key at https://duom.cloud/account/keys and set DUOM_API_KEY.` }, 429);
// Without a key, searching and listing through the API covers MCP servers only (the website stays open to all).
export const KEY_REQUIRED = {
  error: "api_key_required",
  message: "Searching skills, stacks and rules through the API needs a free DuoM API key (installing them does not): sign in at https://duom.cloud/account/keys and send it as Authorization: Bearer <key> (CLI and local MCP: set DUOM_API_KEY).",
};
export const keyRequired = () => json(KEY_REQUIRED, 401);
export const notFound = () => json({ error: "not_found" }, 404);
export const badRequest = (error: string) => json({ error }, 400);
