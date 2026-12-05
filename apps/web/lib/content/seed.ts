// Writes DUOM's own content (rule templates and stacks) into the catalog. Safe to run again: it upserts.
import { inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { items } from "@/db/schema";
import { signalSummary } from "../derive";
import type { Signal } from "../signals";
import { RULES } from "./rules";
import { STACKS } from "./stacks";

const DUOM = { ownerName: "DUOM", source: "duom", status: "active", kinds: [] as string[], listed: true, featured: false };

export async function seedContent(db: Db) {
  const now = new Date();
  const rules = RULES.map((r) => ({
    ...DUOM,
    name: `rule/${r.id}`,
    type: "rule" as const,
    title: r.title,
    description: r.description,
    version: "1",
    category: r.category,
    content: { kind: "rule" as const, body: r.body },
    license: "CC0-1.0",
    readmeMd: r.body,
    readmeFetchedAt: now,
    registryUpdatedAt: now,
    firstSeenAt: now,
    signals: [] as Signal[],
    signalCount: 0,
    signalLevel: null,
  }));

  // A stack carries the strongest signal of its members, so the list shows it before anyone opens it.
  const memberNames = [...new Set(STACKS.flatMap((s) => s.members))];
  const members = await db.select({ name: items.name, title: items.title, signals: items.signals, status: items.status }).from(items).where(inArray(items.name, memberNames));
  const known = new Map(members.filter((m) => m.status === "active").map((m) => [m.name, m]));
  const missing = memberNames.filter((n) => !known.has(n) && !n.startsWith("rule/"));
  const stacks = STACKS.map((s) => {
    const signals = s.members.flatMap((n) => (known.get(n)?.signals ?? []).map((x) => ({ ...x, evidence: `${known.get(n)!.title}: ${x.evidence}` })));
    return {
      ...DUOM,
      name: `stack/${s.id}`,
      type: "stack" as const,
      title: s.title,
      description: s.description,
      version: "1",
      category: s.category,
      featured: true,
      content: { kind: "stack" as const, members: s.members },
      license: null,
      readmeMd: null,
      readmeFetchedAt: now,
      registryUpdatedAt: now,
      firstSeenAt: now,
      signals,
      ...signalSummary(signals),
    };
  });

  const rows = [...rules, ...stacks];
  await db
    .insert(items)
    .values(rows)
    .onConflictDoUpdate({
      target: items.name,
      set: {
        title: sql`excluded.title`,
        description: sql`excluded.description`,
        category: sql`excluded.category`,
        featured: sql`excluded.featured`,
        content: sql`excluded.content`,
        readmeMd: sql`excluded.readme_md`,
        signals: sql`excluded.signals`,
        signalCount: sql`excluded.signal_count`,
        signalLevel: sql`excluded.signal_level`,
        registryUpdatedAt: sql`case when ${items.content} is distinct from excluded.content then excluded.registry_updated_at else ${items.registryUpdatedAt} end`,
      },
    });
  return { rules: rules.length, stacks: stacks.length, missingMembers: missing };
}
