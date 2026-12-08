// Runs a catalog job outside Vercel (a laptop or GitHub Actions), so it uses none of Vercel's function CPU.
// npx tsx --env-file=.env.deploy scripts/job.ts <icons|popularity|content|code> [rounds]
// The site shows the results after its next revalidation (the daily sync job).
import { getDb } from "@/db/client";
import { seedContent } from "@/lib/content/seed";
import { refreshCodeSignals } from "@/lib/code-scan";
import { refreshIcons } from "@/lib/icons";
import { refreshPopularity } from "@/lib/popularity";

const [job, rounds = "1"] = process.argv.slice(2);
async function main() {
const db = await getDb();
for (let i = 1; i <= Number(rounds); i++) {
  const r: { remaining?: number } = (
    job === "icons" ? await refreshIcons(db, 500) : job === "popularity" ? await refreshPopularity(db, 3000) : job === "content" ? await seedContent(db) : job === "code" ? await refreshCodeSignals(db) : (() => { throw new Error(`unknown job ${job}`); })()) as { remaining?: number };
  console.log(job, i, JSON.stringify(r).slice(0, 200));
  if (!r.remaining) break;
}
}
main().then(() => process.exit(0), (e) => (console.error(e), process.exit(1)));
