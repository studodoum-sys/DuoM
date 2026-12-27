import { spreadOwners } from "./spread-owners.ts";

// The skills tab's first screen: shelves instead of one long list, where a single repo filled the top 15 places.
type Shelved = { name: string; ownerName: string | null; category: string | null; featured: boolean; icon: string | null };
const owner = (r: Shelved) => r.ownerName ?? r.name.split("/")[1] ?? r.name;

// GitHub logins of official skill makers, shown as the company name. A login missing here shows as is.
const MAKER_NAMES: Record<string, string> = {
  anthropics: "Anthropic", openai: "OpenAI", microsoft: "Microsoft", trailofbits: "Trail of Bits", getsentry: "Sentry",
  expo: "Expo", cloudflare: "Cloudflare", huggingface: "Hugging Face", firebase: "Firebase", callstackincubator: "Callstack",
  github: "GitHub", ComposioHQ: "Composio", stripe: "Stripe", mongodb: "MongoDB", neondatabase: "Neon", "google-gemini": "Google Gemini", supabase: "Supabase", "vercel-labs": "Vercel",
  "shadcn-ui": "shadcn/ui", angular: "Angular", sveltejs: "Svelte", laravel: "Laravel", dotnet: ".NET", flutter: "Flutter", hashicorp: "HashiCorp", docker: "Docker",
  pulumi: "Pulumi", grafana: "Grafana", prisma: "Prisma", planetscale: "PlanetScale", redis: "Redis", clickhouse: "ClickHouse", duckdb: "DuckDB", timescale: "Timescale",
  convex: "Convex", clerk: "Clerk", resend: "Resend", twilio: "Twilio", "sanity-io": "Sanity", algolia: "Algolia", netlify: "Netlify", "render-oss": "Render",
  railwayapp: "Railway", "langchain-ai": "LangChain", livekit: "LiveKit", elevenlabs: "ElevenLabs", "tavily-ai": "Tavily", temporalio: "Temporal", "cypress-io": "Cypress",
  "google-labs-code": "Google Labs",
};
export const makerName = (login: string) => MAKER_NAMES[login] ?? login;

// Rows come most popular first. Popular takes one skill per maker; a category row skips skills already shown above it.
// Only the largest categories get a row ("other" never); every category stays in the chips.
export function pickShelves<T extends Shelved>(rows: T[], size = 6, perCat = 4, maxCats = 6) {
  const shown = new Set<string>();
  const take = (list: T[], n: number) => {
    const seen = new Set<string>();
    const out = list.filter((r) => !shown.has(r.name) && !seen.has(owner(r)) && seen.add(owner(r))).slice(0, n);
    for (const r of out) shown.add(r.name);
    return out;
  };
  const makers = new Map<string, { count: number; icon: string | null }>();
  const groups = new Map<string, T[]>();
  for (const r of rows) {
    if (r.featured) {
      const m = makers.get(owner(r));
      makers.set(owner(r), { count: (m?.count ?? 0) + 1, icon: m?.icon ?? r.icon }); // icon of its most popular skill
    }
    const c = r.category ?? "other";
    groups.set(c, [...(groups.get(c) ?? []), r]);
  }
  const bySize = [...groups].sort((a, b) => b[1].length - a[1].length);
  const popular = take(rows, size);
  return {
    popular,
    // Official makers, most official skills first.
    makers: [...makers].sort((a, b) => b[1].count - a[1].count).map(([id, m]) => ({ id, name: makerName(id), ...m })),
    // Chips: every category with its count, "other" last.
    chips: [...bySize.filter(([id]) => id !== "other"), ...bySize.filter(([id]) => id === "other")].map(([id, list]) => ({ id, total: list.length })),
    cats: bySize
      .filter(([id]) => id !== "other")
      .slice(0, maxCats)
      .map(([id, list]) => ({ id, total: list.length, rows: take(list, perCat) }))
      .filter((c) => c.rows.length === perCat), // a half-empty row looks broken
  };
}

// The shelves and the home page's passing skills as names only, for the file the nightly `lists` job writes: reading all
// 2,700 cards to show 30 of them was about 1 MB of the database's monthly traffic at every start of a server.
export function shelfNames<T extends Shelved>(rows: T[]) {
  const { popular, cats, ...rest } = pickShelves(rows);
  const names = (list: T[]) => list.map((r) => r.name);
  return { ...rest, popular: names(popular), cats: cats.map((c) => ({ ...c, rows: names(c.rows) })), top: names(spreadOwners(rows).slice(0, 20)) };
}

// The same shelves with their cards. A name without a card (hidden since) is left out.
export function shelvesOf<T extends { name: string }>(saved: Pick<ReturnType<typeof shelfNames>, "popular" | "makers" | "chips" | "cats">, cards: T[]) {
  const found = new Map(cards.map((r) => [r.name, r]));
  const rows = (names: string[]) => names.flatMap((n) => found.get(n) ?? []);
  return { popular: rows(saved.popular), makers: saved.makers, chips: saved.chips, cats: saved.cats.map((c) => ({ ...c, rows: rows(c.rows) })) };
}
