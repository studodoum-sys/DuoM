import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { items } from "@/db/schema";

const DAY = 86_400_000;
const MAX = 200_000; // characters kept; longer READMEs are cut

// owner/repo[/subfolder] for GitHub repositories, else null (README support for other hosts later).
export function readmeBase(repoUrl: string | null, subfolder?: string) {
  const m = repoUrl?.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i);
  if (!m) return null;
  const sub = (subfolder ?? "").replace(/^\/+|\/+$/g, "");
  if (sub.split("/").some((p) => p === ".." || p === ".")) return null;
  const path = sub ? `${sub}/` : "";
  return {
    raw: `https://raw.githubusercontent.com/${m[1]}/${m[2]}/HEAD/${path}`,
    blob: `https://github.com/${m[1]}/${m[2]}/blob/HEAD/${path}`,
  };
}

async function fetchReadme(raw: string) {
  for (const f of ["README.md", "readme.md", "Readme.md", "README.MD", "README"]) {
    const res = await fetch(raw + f, { signal: AbortSignal.timeout(5000) }).catch(() => null);
    if (res?.ok) return (await res.text()).slice(0, MAX);
  }
  return null;
}

// README for the detail page: cached in the DB for a day, fetched from GitHub on the first view after that.
export async function getReadme(s: { name: string; repoUrl: string | null; readmeMd: string | null; readmeFetchedAt: Date | null; subfolder?: string }) {
  if (s.readmeFetchedAt && Date.now() - s.readmeFetchedAt.getTime() < DAY) return s.readmeMd;
  const base = readmeBase(s.repoUrl, s.subfolder);
  if (!base) return null;
  const md = await fetchReadme(base.raw);
  // A failed fetch keeps the old copy; the next view retries.
  if (md === null && s.readmeMd) return s.readmeMd;
  const db = await getDb();
  await db.update(items).set({ readmeMd: md, readmeFetchedAt: new Date() }).where(eq(items.name, s.name));
  return md;
}
