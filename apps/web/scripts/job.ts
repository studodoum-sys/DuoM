// Runs a catalog job outside Vercel (a laptop or GitHub Actions), so it uses none of Vercel's function CPU.
// npx tsx --env-file=.env.deploy scripts/job.ts <sync|sync-full|icons|popularity|content|skills-big|code|readings|origins|releases|tools|deps|advisories|vulns|readme|lists|related|tidy|translate-ko|translate-ja|translate-zh> [rounds]
// readings <minutes> <i/n>: what the packages' code can do; n runs side by side share the list, this one is number i (from 0).
// origins <minutes> <all>: packages without a signature against their public source; without "all" those of the last 3 days.
// releases <minutes>: compares the new releases of the 500 most popular packages with the ones before them.
// advisories <repositories>: the advisories makers published on their own repository, for vulns and the checks on the site.
// The site shows the results after POST /api/internal/revalidate (the daily workflow calls it last).
import { getDb } from "@/db/client";
import { saveLists, saveRelated } from "@/lib/catalog";
import { seedContent } from "@/lib/content/seed";
import { SKILL_SOURCES } from "@/lib/content/skill-sources";
import { importSkillRepo } from "@/lib/content/skills";
import { refreshCodeSignals, refreshDeps, refreshTools, refreshVulns } from "@/lib/code-scan";
import { refreshIcons } from "@/lib/icons";
import { refreshMakerAdvisories } from "@/lib/maker-advisories";
import { refreshPopularity } from "@/lib/popularity";
import { refreshReadings } from "@/lib/read-package";
import { refreshReadmes } from "@/lib/readme";
import { refreshOrigins } from "@/lib/source-check";
import { watchReleases } from "@/lib/release-watch";
import { syncRegistry } from "@/lib/sync";
import { tidyIndexes } from "@/lib/tidy";
import { translateTop } from "@/lib/translate";

const [job, rounds = "1", share = "0/1"] = process.argv.slice(2);
// Skill repos too big for a Vercel function. A failed repo is reported (exit 2, a warning) and the others still import.
async function bigSkills() {
  const db = await getDb();
  const out = [];
  for (const s of SKILL_SOURCES.filter((x) => x.big)) out.push(await importSkillRepo(db, s).catch((e) => ({ repo: s.repo, error: String(e) })));
  const failed = out.filter((x) => "error" in x);
  return { skills: out, ...(failed.length ? { stopped: failed.map((x) => `${x.repo}: ${(x as { error: string }).error}`).join("; ") } : {}) };
}

// Exit 0: done. Exit 2: stopped early on its own terms (quota, bad answers), shown as a warning. A throw exits 1.
async function main() {
const db = await getDb();
let r: { remaining?: number; error?: string; stopped?: string } = {};
// The workflow kills a job at 50 minutes, silently: no new round starts after 35, so a round has to end within 15. The rest waits for the next run.
const until = Date.now() + 35 * 60_000;
for (let i = 1; i <= Number(rounds) && Date.now() < until; i++) {
  r = (
    job.startsWith("sync") ? await syncRegistry(db, job === "sync-full") : job.startsWith("translate-") ? await translateTop(db, job.slice(10), 5 * 60_000) : job === "icons" ? await refreshIcons(db, 500, i === 1 && process.env.RETRY_ICONS === "true") : job === "popularity" ? await refreshPopularity(db, 1000) : job === "content" ? await seedContent(db) : job === "skills-big" ? await bigSkills() : job === "code" ? await refreshCodeSignals(db) : job === "readings" ? await refreshReadings(db, Number(rounds), [Number(share.split("/")[0]), Number(share.split("/")[1])]) : job === "origins" ? await refreshOrigins(db, Number(rounds), share === "all" ? null : 3) : job === "releases" ? await watchReleases(db, Number(rounds)) : job === "tools" ? await refreshTools(db) : job === "deps" ? await refreshDeps(db) : job === "advisories" ? await refreshMakerAdvisories(db, Number(rounds)) : job === "vulns" ? await refreshVulns(db) : job === "readme" ? await refreshReadmes(db) : job === "lists" ? await saveLists(db) : job === "related" ? await saveRelated(db) : job === "tidy" ? await tidyIndexes(db) : (() => { throw new Error(`unknown job ${job}`); })()) as { remaining?: number };
  console.log(job, i, JSON.stringify(r).slice(0, 200));
  if (!r.remaining || r.error || r.stopped) break;
}
return r.error || r.stopped ? 2 : 0;
}
// The error also goes to stdout as one line, so the workflow log always shows why a job failed.
main().then((code) => process.exit(code), (e) => (console.log(job, "error", String(e).slice(0, 250)), console.error(e), process.exit(1)));
