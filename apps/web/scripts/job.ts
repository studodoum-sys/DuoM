// Runs a catalog job outside Vercel (a laptop or GitHub Actions), so it uses none of Vercel's function CPU.
// npx tsx --env-file=.env.deploy scripts/job.ts <sync|icons|popularity|content|code|translate-ko|translate-ja|translate-zh> [rounds]
// The site shows the results after POST /api/internal/revalidate (the daily workflow calls it last).
import { getDb } from "@/db/client";
import { seedContent } from "@/lib/content/seed";
import { refreshCodeSignals } from "@/lib/code-scan";
import { refreshIcons } from "@/lib/icons";
import { refreshPopularity } from "@/lib/popularity";
import { syncRegistry } from "@/lib/sync";
import { translateTop } from "@/lib/translate";

const [job, rounds = "1"] = process.argv.slice(2);
// Exit 0: done. Exit 2: stopped early on its own terms (quota, bad answers), shown as a warning. A throw exits 1.
async function main() {
const db = await getDb();
let r: { remaining?: number; error?: string; stopped?: string } = {};
// The workflow kills a job at 50 minutes, silently: no new round starts after 35 (a popularity round takes ~10). The rest waits for the next run.
const until = Date.now() + 35 * 60_000;
for (let i = 1; i <= Number(rounds) && Date.now() < until; i++) {
  r = (
    job === "sync" ? await syncRegistry(db) : job.startsWith("translate-") ? await translateTop(db, job.slice(10), 5 * 60_000) : job === "icons" ? await refreshIcons(db, 500, i === 1 && process.env.RETRY_ICONS === "true") : job === "popularity" ? await refreshPopularity(db, 3000) : job === "content" ? await seedContent(db) : job === "code" ? await refreshCodeSignals(db) : (() => { throw new Error(`unknown job ${job}`); })()) as { remaining?: number };
  console.log(job, i, JSON.stringify(r).slice(0, 200));
  if (!r.remaining || r.error || r.stopped) break;
}
return r.error || r.stopped ? 2 : 0;
}
// The error also goes to stdout as one line, so the workflow log always shows why a job failed.
main().then((code) => process.exit(code), (e) => (console.log(job, "error", String(e).slice(0, 250)), console.error(e), process.exit(1)));
