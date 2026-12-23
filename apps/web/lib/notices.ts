// What the bell shows, read from what is already stored: replies to the user's reviews, and the watched servers a
// watch email was sent about (one line per server, its latest state). Nothing new is stored: when the bell was last opened stays in the browser.
import { and, desc, eq, inArray, isNotNull, isNull, ne } from "drizzle-orm";
import { getAccountsDb, getDb } from "../db/client";
import { items, reviewReplies, reviews, watches } from "../db/schema";
import { itemPath } from "./catalog";
import { parts } from "./watch";

const MAX = 20;
type Event = { item: string; at: Date } & ({ kind: "reply"; detail: string } | { kind: "advisory"; detail: string } | { kind: "major"; detail: string } | { kind: "news"; detail: string });
export type Notice = Event & { title: string; href: string };

export async function noticeEvents(userId: string): Promise<Event[]> {
  const db = await getAccountsDb();
  const [replies, watched] = await Promise.all([
    db
      .select({ item: reviews.item, at: reviewReplies.createdAt, body: reviewReplies.body })
      .from(reviewReplies)
      .innerJoin(reviews, eq(reviews.id, reviewReplies.reviewId))
      .where(and(eq(reviews.userId, userId), ne(reviewReplies.userId, userId), isNull(reviewReplies.hiddenAt), isNull(reviews.hiddenAt)))
      .orderBy(desc(reviewReplies.createdAt))
      .limit(MAX),
    db.select({ item: watches.itemName, at: watches.sentAt, key: watches.sentKey }).from(watches).where(and(eq(watches.userId, userId), isNotNull(watches.sentAt))).orderBy(desc(watches.sentAt)).limit(MAX),
  ]);
  const all: Event[] = [
    ...replies.map((r) => ({ kind: "reply" as const, item: r.item, at: r.at, detail: r.body.slice(0, 120) })),
    ...watched.flatMap((w): Event[] => {
      const { adv, major, told } = parts(w.key);
      if (!w.at || (!adv.length && !major && !told)) return [];
      return [told ? { kind: "news", item: w.item, at: w.at, detail: told } : adv.length ? { kind: "advisory", item: w.item, at: w.at, detail: adv.slice(0, 3).join(", ") } : { kind: "major", item: w.item, at: w.at, detail: String(major) }];
    }),
  ];
  return all.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, MAX);
}

// With the item's title and page; an item that is gone from the catalog has neither, so its line is dropped.
export async function noticesOf(userId: string): Promise<Notice[]> {
  const events = await noticeEvents(userId);
  if (!events.length) return [];
  const db = await getDb();
  const rows = await db.select({ name: items.name, type: items.type, title: items.title }).from(items).where(and(inArray(items.name, events.map((e) => e.item)), isNull(items.hiddenAt)));
  const by = new Map(rows.map((r) => [r.name, r]));
  return events.flatMap((e) => {
    const it = by.get(e.item);
    return it ? [{ ...e, title: it.title, href: itemPath(it.name, it.type) + (e.kind === "reply" ? "#reviews" : "") }] : [];
  });
}
