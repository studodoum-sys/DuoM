import { timingSafeEqual } from "node:crypto";

// Internal job routes are called by cron (later Inngest) or the admin console with `Authorization: Bearer $SYNC_SECRET`.
export function authorized(req: Request) {
  const secret = process.env.SYNC_SECRET;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return !!secret && got.length === want.length && timingSafeEqual(got, want);
}
