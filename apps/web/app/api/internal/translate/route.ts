import { inArray, sql } from "drizzle-orm";
import { getDb, flush } from "@/db/client";
import { items, translations } from "@/db/schema";
import { authorized } from "@/lib/internal-auth";
import { translatable, translateTop, translationConfigured } from "@/lib/translate";

// Vercel: the longest a function may run on the free plan (with fluid compute).
export const maxDuration = 300;

// Translates the most popular untranslated descriptions into ?lang= (ko, ja or zh) for about four minutes. Call until
// `remaining` is 0;
// pages also translate what they show on their own.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const lang = new URL(req.url).searchParams.get("lang") ?? "";
  if (!translatable(lang)) return Response.json({ error: "lang must be ko, ja or zh" }, { status: 400 });
  if (!translationConfigured()) return Response.json({ error: "GEMINI_API_KEY is not set" }, { status: 503 });
  try {
    const r = await translateTop(await getDb(), lang);
    await flush("translations");
    return Response.json(r);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}

// Hand-made corrections: {"lang":"ko","items":[{"name":"io.github.x/y","text":"…"}]}. Replaces the stored translation
// of each item's current description (kept like any other translation).
export async function PUT(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { lang?: unknown; items?: unknown } | null;
  const lang = typeof body?.lang === "string" ? body.lang : "";
  const list = Array.isArray(body?.items) ? body.items : [];
  if (!translatable(lang)) return Response.json({ error: "lang must be ko, ja or zh" }, { status: 400 });
  const fixes = list.filter(
    (x): x is { name: string; text: string } => typeof x?.name === "string" && typeof x?.text === "string" && !!x.text.trim() && x.text.length <= 2000,
  );
  if (!fixes.length || fixes.length !== list.length || fixes.length > 200) return Response.json({ error: "items: 1–200 of {name, text}" }, { status: 400 });
  const db = await getDb();
  const found = await db.select({ name: items.name, description: items.description }).from(items).where(inArray(items.name, fixes.map((f) => f.name)));
  const source = new Map(found.map((f) => [f.name, f.description]));
  const rows = fixes.filter((f) => source.has(f.name)).map((f) => ({ name: f.name, lang, source: source.get(f.name)!, text: f.text.trim() }));
  if (rows.length)
    await db
      .insert(translations)
      .values(rows)
      .onConflictDoUpdate({ target: [translations.name, translations.lang], set: { source: sql`excluded.source`, text: sql`excluded.text`, createdAt: sql`now()` } });
  await flush("translations");
  return Response.json({ saved: rows.length, unknown: fixes.filter((f) => !source.has(f.name)).map((f) => f.name) });
}
