import { timingSafeEqual } from "node:crypto";

// Internal job routes are called by cron (later Inngest) or the admin console with `Authorization: Bearer $SYNC_SECRET`.
export function authorized(req: Request) {
  // Trimmed: a value pasted into the Vercel dashboard can carry a trailing newline or space.
  const secret = process.env.SYNC_SECRET?.trim();
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return !!secret && got.length === want.length && timingSafeEqual(got, want);
}
