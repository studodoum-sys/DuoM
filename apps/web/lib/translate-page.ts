import { createHash } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/db/client";
import { translations } from "@/db/schema";
import { DOC_MAX, localize, makesTranslations, translatable, translateDoc, translateInBackground, translationConfigured } from "./translate";

type WithText = { name: string; description: string };

// For pages: stored translations now, and the missing ones made after the response is sent.
export async function inLang<T extends WithText>(rows: T[], lang: string, background = true) {
  if (!translatable(lang) || rows.length === 0) return rows as (T & { original?: string })[];
  const db = await getDb();
  if (background && makesTranslations(lang)) after(() => translateInBackground(db, rows, lang));
  return localize(db, rows, lang);
}

// A document (README, SKILL.md) in the reader's language: the stored translation if there is one (kept even when the
// original changes later), otherwise the original now and a translation in the background. Stored under "doc:<item name>".
const docRunning = new Set<string>();
export async function docInLang(name: string, md: string, lang: string, background = true): Promise<{ md: string; translated: boolean; pending: boolean }> {
  if (!translatable(lang) || !translationConfigured() || !md.trim() || md.length > DOC_MAX) return { md, translated: false, pending: false };
  const db = await getDb();
  const key = `doc:${name}`;
  const hash = createHash("sha256").update(md).digest("hex");
  const [row] = await db
    .select({ source: translations.source, text: translations.text })
    .from(translations)
    .where(and(eq(translations.name, key), eq(translations.lang, lang)));
  if (row) return { md: row.text, translated: true, pending: false };
  if (!makesTranslations(lang)) return { md, translated: false, pending: false };
  const job = `${key}:${lang}`;
  if (background && !docRunning.has(job) && docRunning.size < 3) {
    docRunning.add(job);
    after(async () => {
      try {
        const text = await translateDoc(md, lang);
        if (text)
          await db
            .insert(translations)
            .values({ name: key, lang, source: hash, text })
            .onConflictDoUpdate({ target: [translations.name, translations.lang], set: { source: hash, text, createdAt: sql`now()` } });
      } catch (e) {
        console.error("translate doc:", String(e));
      } finally {
        docRunning.delete(job);
      }
    });
  }
  return { md, translated: false, pending: true };
}
