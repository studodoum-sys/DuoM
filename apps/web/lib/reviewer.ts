import { and, countDistinct, gte, inArray, isNull, ne } from "drizzle-orm";
import type { Db } from "../db/client";
import { reviews } from "../db/schema.ts";

const REVIEWER_COUNT = 50;

// Who of these people wrote enough reviews for the mark. Stars alone, hidden reviews and the same text again don't count,
// so the mark can't be had by clicking or pasting.
export async function reviewers(db: Db, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const rows = await db
    .select({ id: reviews.userId })
    .from(reviews)
    .where(and(inArray(reviews.userId, ids), isNull(reviews.hiddenAt), ne(reviews.body, "")))
    .groupBy(reviews.userId)
    .having(gte(countDistinct(reviews.body), REVIEWER_COUNT));
  return new Set(rows.map((r) => r.id));
}

// Others see it next to a review from this day on: announced on the privacy page first.
export const reviewerIsPublic = () => Date.now() >= Date.parse("2027-01-08T00:00:00+09:00");
