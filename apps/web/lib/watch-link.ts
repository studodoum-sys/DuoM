import { createHmac, timingSafeEqual } from "node:crypto";

// The "stop these emails" link in a watch, nothing-new (quiet) or maker email: the user id, signed, so the link works without signing in.
// It only opens a page; the stopping is a button there (a mail scanner opening links must not unsubscribe anyone).
export type StopKind = "watch" | "quiet" | "maker";
const sign = (userId: string, kind: StopKind) =>
  createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "")
    .update(`${kind}-stop:${userId}`)
    .digest("base64url");

export function stopToken(userId: string, kind: StopKind = "watch"): string {
  return `${userId}.${sign(userId, kind)}`;
}

export function readStopToken(token: string, kind: StopKind = "watch"): string | null {
  const i = token.lastIndexOf(".");
  if (i < 1 || !process.env.BETTER_AUTH_SECRET) return null;
  const [id, got, want] = [token.slice(0, i), Buffer.from(token.slice(i + 1)), Buffer.from(sign(token.slice(0, i), kind))];
  return got.length === want.length && timingSafeEqual(got, want) ? id : null;
}
