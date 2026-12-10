import { getDb, flush } from "@/db/client";
import { revalidateCatalog } from "@/lib/catalog";
import { seedContent } from "@/lib/content/seed";
import { SKILL_SOURCES } from "@/lib/content/skill-sources";
import { importSkillRepo } from "@/lib/content/skills";
import { authorized } from "@/lib/internal-auth";

// Vercel: the longest a function may run on the free plan (with fluid compute).
export const maxDuration = 300;

// Imports skills from SKILL_SOURCES (or ?repo=owner/name for one), then writes rules and stacks.
// Stacks go last because their risk summary reads the imported members. Run daily.
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const only = new URL(req.url).searchParams.get("repo");
  // Archives over 60 MB (big) would exhaust a function: the GitHub Actions runner imports those (scripts/job.ts skills-big).
  const sources = only ? SKILL_SOURCES.filter((s) => s.repo === only) : SKILL_SOURCES.filter((s) => !s.big);
  const db = await getDb();
  const oidc = req.headers.get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN;
  const skills = [];
  // A few repos at a time: archives can be tens of MB.
  for (let i = 0; i < sources.length; i += 3)
    skills.push(...(await Promise.all(sources.slice(i, i + 3).map((s) => importSkillRepo(db, s, oidc).catch((e) => ({ repo: s.repo, error: String(e) }))))));
  try {
    const content = await seedContent(db);
    revalidateCatalog();
    await flush();
    return Response.json({ skills, content });
  } catch (e) {
    return Response.json({ skills, error: String(e) }, { status: 502 });
  }
}
