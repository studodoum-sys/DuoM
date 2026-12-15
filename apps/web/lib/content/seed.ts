// Writes DUOM's own content (rule templates and stacks) into the catalog. Safe to run again: it upserts.
import { inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { items } from "@/db/schema";
import { signalSummary } from "../derive";
import { storeIconFrom } from "../icons";
import type { Signal } from "../signals";
import { RULES } from "./rules";
import { STACKS } from "./stacks";

// Each rule and stack shows the logo of the project it is about: the GitHub avatar of that project's organization.
// Unlisted ids (general rules) show DuoM's own icon.
const LOGOS: Record<string, string> = {
  nextjs: "vercel", react: "facebook", typescript: "microsoft", python: "python", fastapi: "fastapi", supabase: "supabase", go: "golang",
  "nextjs-supabase": "supabase", "nextjs-vercel": "vercel", "nextjs-neon": "neondatabase", "expo-react-native": "expo",
  "python-fastapi": "fastapi", "web-testing": "microsoft", "github-workflow": "github", "superpowers-workflow": "obra",
  "stripe-payments": "stripe", "cloudflare-workers": "cloudflare", "sentry-debugging": "getsentry", mongodb: "mongodb",
  "firebase-app": "firebase", "design-to-code": "figma", "office-documents": "anthropics", "mcp-builder": "modelcontextprotocol",
  "hugging-face-ml": "huggingface", "gemini-api": "google-gemini", "notion-workspace": "makenotion",
  tailwind: "tailwindlabs", git: "git", postgres: "postgres", docker: "docker", vue: "vuejs", svelte: "sveltejs", angular: "angular", django: "django",
  "spring-boot": "spring-projects", laravel: "laravel", dotnet: "dotnet", rust: "rust-lang", flutter: "flutter", terraform: "hashicorp",
  "tailwind-shadcn": "shadcn-ui", "vue-nuxt": "nuxt", sveltekit: "sveltejs", "dotnet-web": "dotnet", "nextjs-prisma-clerk": "prisma",
  "ai-agents": "langchain-ai", "fast-website": "GoogleChrome",
};

async function logos(ids: string[]) {
  const got = await Promise.all(ids.map((id) => (LOGOS[id] ? storeIconFrom(`https://github.com/${LOGOS[id]}.png?size=128`).catch(() => null) : null)));
  return new Map(ids.map((id, i) => [id, got[i] ? { icon: got[i]!.path, iconHash: got[i]!.hash, iconSource: "github" } : { icon: "/duom-mark.png", iconHash: null, iconSource: "duom" }]));
}

const DUOM = { ownerName: "DuoM", source: "duom", status: "active", kinds: [] as string[], listed: true, featured: false };

export async function seedContent(db: Db) {
  const now = new Date();
  const logo = await logos([...RULES.map((r) => r.id), ...STACKS.map((s) => s.id)]);
  const rules = RULES.map((r) => ({
    ...DUOM,
    ...logo.get(r.id)!,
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
      ...logo.get(s.id)!,
      name: `stack/${s.id}`,
      type: "stack" as const,
      title: s.title,
      description: s.description,
      version: "1",
      category: s.category,
      featured: true,
      content: { kind: "stack" as const, members: s.members, ...(s.notes ? { notes: s.notes } : {}) },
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
        icon: sql`case when ${items.iconSource} = 'upload' then ${items.icon} else excluded.icon end`,
        iconHash: sql`case when ${items.iconSource} = 'upload' then ${items.iconHash} else excluded.icon_hash end`,
        iconSource: sql`case when ${items.iconSource} = 'upload' then ${items.iconSource} else excluded.icon_source end`,
        registryUpdatedAt: sql`case when ${items.content} is distinct from excluded.content then excluded.registry_updated_at else ${items.registryUpdatedAt} end`,
      },
    });
  return { rules: rules.length, stacks: stacks.length, missingMembers: missing };
}
