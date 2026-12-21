"use server";

import { listServers } from "@/lib/catalog";
import { parseParams } from "@/lib/catalog-params";
import { actionLang } from "@/lib/i18n/server";
import { inLang } from "@/lib/translate-page";

// Next page for infinite scroll. Inputs come from the browser, so they are re-validated.
export async function loadServers(params: Record<string, string | boolean>, page: number) {
  const r = await listServers(parseParams(params), Math.min(Math.max(0, Math.floor(Number(page) || 0)), 500), true);
  return { ...r, rows: await inLang(r.rows, await actionLang()) };
}
