import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, or } from "drizzle-orm";
import { getAccountsDb } from "@/db/client";
import { apiKeys } from "@/db/schema";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export const KEY_PREFIX = "duom_live_";

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

// 32 random base62 characters; 256 % 62 bias is removed by rejecting bytes >= 248.
export function newKey() {
  let s = "";
  while (s.length < 32) for (const b of randomBytes(48)) if (b < 248 && s.length < 32) s += ALPHABET[b % 62];
  return KEY_PREFIX + s;
}

export async function createKey(userId: string, name: string, days: number | null) {
  const key = newKey();
  const db = await getAccountsDb();
  await db.insert(apiKeys).values({
    userId,
    name,
    prefix: key.slice(0, KEY_PREFIX.length + 6),
    keyHash: hashKey(key),
    scopes: ["catalog:read"],
    expiresAt: days ? new Date(Date.now() + days * 86_400_000) : null,
  });
  return key; // shown once, never stored
}

// Returns the key row for a valid, unrevoked, unexpired key, else null.
export async function verifyKey(key: string) {
  if (!key.startsWith(KEY_PREFIX)) return null;
  const db = await getAccountsDb();
  const now = new Date();
  const [row] = await db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.keyHash, hashKey(key)), isNull(apiKeys.revokedAt), or(isNull(apiKeys.expiresAt), gt(apiKeys.expiresAt, now))));
  // Throttle the write: one update per key per minute is enough for "last used".
  if (row && (!row.lastUsedAt || now.getTime() - row.lastUsedAt.getTime() > 60_000))
    await db.update(apiKeys).set({ lastUsedAt: now }).where(eq(apiKeys.id, row.id));
  return row ?? null;
}
