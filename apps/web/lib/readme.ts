import { eq } from "drizzle-orm";
import { after } from "next/server";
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

// All spellings at once, first one in this order wins: a repo without a README costs one round trip, not five.
async function fetchReadme(raw: string) {
  const res = await Promise.all(
    ["README.md", "readme.md", "Readme.md", "README.MD", "README"].map((f) =>
      fetch(raw + f, { signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.text() : null), () => null),
    ),
  );
  return res.find((t) => t !== null)?.slice(0, MAX) ?? null;
}

// README for the detail page: cached in the DB for a day. A stale copy is shown at once and refreshed after the response;
// only an item seen for the first time waits for GitHub.
export async function getReadme(s: { name: string; repoUrl: string | null; readmeMd: string | null; readmeFetchedAt: Date | null; subfolder?: string }, refreshIt = true) {
  if (!refreshIt || (s.readmeFetchedAt && Date.now() - s.readmeFetchedAt.getTime() < DAY)) return s.readmeMd;
  const base = readmeBase(s.repoUrl, s.subfolder);
  if (!base) return null;
  const refresh = async () => {
    const md = await fetchReadme(base.raw);
    // A failed fetch keeps the old copy; the next view retries.
    if (md === null && s.readmeMd) return s.readmeMd;
    const db = await getDb();
    await db.update(items).set({ readmeMd: md, readmeFetchedAt: new Date() }).where(eq(items.name, s.name));
    return md;
  };
  if (!s.readmeFetchedAt) return refresh();
  after(() => refresh().catch(() => {}));
  return s.readmeMd;
}
