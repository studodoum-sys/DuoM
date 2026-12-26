import { sql } from "drizzle-orm";
import { items } from "@/db/schema";

// The MCP servers offered to search engines (sitemap, READMEs read ahead). Most people who come from Google land on a little-known
// server, so the bar is low; list_score takes 20 points off a repo's third server on, which keeps the mass-published ones out.
// About 43,000 of 61,000 on 2026-12-25; with the other pages it must stay under the 50,000 addresses of one sitemap.
export const inSearch = sql<boolean>`(${items.popularity} >= 20 or coalesce(${items.listScore}, ${items.popularity}) >= 5)`;

// The date a server's or a skill's page changed, for the sitemaps. On 2026-12-26 (Korean time) every server page got a new title and
// the "Is it safe?" answer, and every skill page a new title and the steps for the Claude app: without that date Google keeps the old ones.
const PAGE_CHANGED = new Date("2026-12-25T15:00:00Z");
export const pageChanged = (updated: Date) => (updated > PAGE_CHANGED ? updated : PAGE_CHANGED);
