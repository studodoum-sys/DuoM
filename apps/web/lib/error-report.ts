import { createHash } from "node:crypto";

// What an error mail may say. Error messages can quote what people typed or stored (a failed query lists its values),
// so addresses, quoted text, query values and long codes are cut, and the page is named by its pattern
// (/[lang]/account), never by the address someone opened.

export type ErrorContext = { routePath: string; routeType: string };

const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
const field = (e: unknown, k: string) => (typeof e === "object" && e !== null && k in e ? text((e as Record<string, unknown>)[k]) : "");
// What it all started from: a session error wraps a query error, which wraps the lost connection.
const rootOf = (e: unknown, depth = 5): unknown =>
  depth && typeof e === "object" && e !== null && "cause" in e && e.cause ? rootOf(e.cause, depth - 1) : e;

export function redact(s: string) {
  return s
    .split(/\n?params:/i)[0]
    .replace(/https?:\/\/\S+/g, "[url]")
    .replace(/\S+@\S+/g, "[email]")
    // A failed query carries its values in params, so its double quotes only hold table and column names: worth keeping.
    // A ' inside a word is an apostrophe (couldn't, O'Brien), not the start or end of a quote.
    .replace(s.startsWith("Failed query:") ? /(?<!\w)'[\s\S]*?'(?!\w)/g : /(?<!\w)'[\s\S]*?'(?!\w)|"[^"]*"|“[^”]*”/g, "[…]")
    .replace(/\b[\w-]{20,}\b/g, "[code]")
    .replace(/\d+(\.\d+){3}|\b\d{4,}\b/g, "[n]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

// Not faults of the site: the reader closed the tab, or a bot or an old tab posted to a form that no longer exists.
// "resumable slots": React could not continue a prerendered page on the server and drew it in the browser instead; the
// reader sees the page (2026-12-17, once on the home page, not reproduced). It stays in the server log.
const IGNORE = /aborted|ECONNRESET|EPIPE|Failed to find Server Action|Couldn't find all resumable slots/i;

export function describeError(error: unknown, ctx: ErrorContext, host: string) {
  const root = rootOf(error);
  // Only when nothing wraps it: the same words under a query mean the database hung up, and that is ours to fix.
  if (root === error && IGNORE.test(`${field(error, "message")} ${field(error, "code")}`)) return null;
  const name = field(error, "name") || "Error";
  const code = field(root, "code") || field(error, "code");
  const parts = [redact(field(error, "message")), root === error ? "" : redact(field(root, "message"))].filter(Boolean);
  // The same fault on the same page is one key, whoever met it. A lost connection (ECONNREFUSED, ETIMEDOUT…) breaks every
  // page and every query at once, so it is one key for the whole site.
  const same = /^E[A-Z]+$/.test(code) ? [code] : [name, code, ctx.routePath, ...parts];
  const key = createHash("sha256").update(same.join("|")).digest("hex").slice(0, 12);
  return {
    key,
    subject: `[DuoM] 사이트 오류: ${ctx.routePath}`,
    text: [
      `${ctx.routePath} 에서 오류가 났어요.`,
      "",
      `종류: ${[name, code].filter(Boolean).join(" · ")}`,
      `내용: ${parts.join(" / ") || "(없음)"}`,
      `어디서: ${ctx.routeType}, ${host}`,
      `오류 번호: ${field(error, "digest") || "(없음)"}`,
      `시각: ${new Date().toISOString()}`,
      "",
      "같은 오류는 하루(UTC 기준)에 한 번만 보내요. 개인정보가 될 수 있는 값은 지웠어요.",
      "자세한 기록은 서버 로그에서 오류 번호로 찾을 수 있어요.",
    ].join("\n"),
  };
}
