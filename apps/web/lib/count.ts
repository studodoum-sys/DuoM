import { sql } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/db/client";
import { mcpCalls } from "@/db/schema";

// Who asked for a config check. Installed CLIs send nothing, so "cli" stands for every caller that doesn't say.
export const CHECK_FROM = ["web", "example", "action", "cli", "watch"] as const;

// One counter per name per day, written after the response; best-effort, a failed write only loses one count.
export function count(tool: string) {
  after(async () => {
    const day = new Date().toISOString().slice(0, 10);
    const db = await getDb();
    await db
      .insert(mcpCalls)
      .values({ day, tool, calls: 1 })
      .onConflictDoUpdate({ target: [mcpCalls.day, mcpCalls.tool], set: { calls: sql`${mcpCalls.calls} + 1` } })
      .catch(() => {});
  });
}
