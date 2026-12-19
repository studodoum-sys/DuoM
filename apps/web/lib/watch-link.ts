import { createHmac, timingSafeEqual } from "node:crypto";

// The "stop all emails" link in a watch email: the user id, signed, so the link works without signing in.
// It only opens a page; the stopping is a button there (a mail scanner opening links must not unsubscribe anyone).
const sign = (userId: string) =>
  createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "")
    .update(`watch-stop:${userId}`)
    .digest("base64url");

export function stopToken(userId: string): string {
  return `${userId}.${sign(userId)}`;
}

export function readStopToken(token: string): string | null {
  const i = token.lastIndexOf(".");
  if (i < 1 || !process.env.BETTER_AUTH_SECRET) return null;
  const [id, got, want] = [token.slice(0, i), Buffer.from(token.slice(i + 1)), Buffer.from(sign(token.slice(0, i)))];
  return got.length === want.length && timingSafeEqual(got, want) ? id : null;
}
