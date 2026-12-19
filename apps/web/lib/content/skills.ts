// Imports Agent Skills (folders with a SKILL.md) from public GitHub repositories.
// The repo archive comes from codeload, which is not counted against the GitHub API limit; one optional
// API call per repo adds stars. Only skills under an open license are kept.
import { and, like, notInArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { items } from "@/db/schema";
import { classifySkill } from "../skill-text";
import { humanize, signalSummary } from "../derive";
import { storeIconFrom } from "../icons";
import { popularityScore } from "../popularity";
import { safeFetch } from "../safe-fetch";
import { allowed, licenseFromField, licenseFromText } from "./license";
import { frontmatter, scanSkill } from "./skill-scan";
import { untar, type TarFile } from "./tar";

// community: a collection gathered from many authors, so not marked as the company's own.
// only: skill folders to take, for repos that also hold skills meant for their own team, tests or old versions.
export type SkillSource = { repo: string; person?: boolean; icon?: string; community?: boolean; big?: boolean; only?: RegExp };

const MAX_FILES = 150;
const MAX_SKILL_BYTES = 5 * 1024 * 1024;
const LICENSE_FILE = /^(LICEN[CS]E|COPYING)(\.(md|txt))?$/i;
const SKIP_DIR = /(^|\/)(node_modules|\.git|vendor|dist|build)(\/|$)/;
const decode = (b: Uint8Array) => new TextDecoder().decode(b);
const binary = (b: Uint8Array) => b.subarray(0, 8000).includes(0);

async function stars(repo: string) {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com/repos/${repo}`, {
    headers: { "user-agent": "duom", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res?.ok) return null; // rate limited or gone: keep what is stored
  return ((await res.json()) as { stargazers_count?: number }).stargazers_count ?? null;
}

const licenseFileIn = (files: TarFile[], dir: string) => files.find((x) => x.path.slice(0, x.path.lastIndexOf("/") + 1) === dir && LICENSE_FILE.test(x.path.slice(dir.length)));
const licenseIn = (files: TarFile[], dir: string) => {
  const f = licenseFileIn(files, dir);
  return f ? licenseFromText(decode(f.data)) : null;
};

// Per-skill install counts from skills.sh, keyed by skill slug. Its API takes a Vercel OIDC token, which our functions
// get on each request (x-vercel-oidc-token); without one (local runs) skills keep their stored counts.
async function skillInstalls(repo: string, oidc: string | undefined) {
  if (!oidc) return null;
  const res = await fetch(`https://skills.sh/api/v1/skills?source=${encodeURIComponent(repo)}&per_page=500`, {
    headers: { authorization: `Bearer ${oidc}`, "user-agent": "duom" },
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const body = (await res.json().catch(() => null)) as { data?: { slug?: string; installs?: number }[] } | null;
  return new Map((body?.data ?? []).filter((s) => s.slug && typeof s.installs === "number").map((s) => [s.slug!.toLowerCase(), s.installs!]));
}

export async function importSkillRepo(db: Db, src: SkillSource, oidc?: string) {
  const [owner, repo] = src.repo.split("/");
  const MB = 1024 * 1024;
  const res = await safeFetch(`https://codeload.github.com/${owner}/${repo}/tar.gz/HEAD`, src.big ? { maxBytes: 500 * MB, timeoutMs: 300_000 } : { maxBytes: 60 * MB, timeoutMs: 60_000 });
  if (!res) throw new Error(`${src.repo}: archive download failed`);
  const { files: raw, commit } = untar(res.body, src.big ? 3000 * MB : undefined);
  if (!commit) throw new Error(`${src.repo}: archive has no commit id`);
  // Drop the "repo-HEAD/" top folder.
  const files = raw.map((f) => ({ ...f, path: f.path.slice(f.path.indexOf("/") + 1) })).filter((f) => f.path && !SKIP_DIR.test(f.path));
  const repoLicense = licenseIn(files, "");
  const skillDirs = files.filter((f) => /(^|\/)SKILL\.md$/.test(f.path)).map((f) => f.path.slice(0, -"SKILL.md".length));

  const [count, icon, installs] = await Promise.all([stars(src.repo), src.icon ? storeIconFrom(src.icon) : src.person ? null : storeIconFrom(`https://github.com/${owner}.png?size=128`), skillInstalls(src.repo, oidc)]);
  const rows = [];
  const skipped: Record<string, number> = {};
  const skip = (why: string) => (skipped[why] = (skipped[why] ?? 0) + 1);

  for (const dir of skillDirs.filter((d) => src.only?.test(d) ?? true)) {
    if (/(^|\/)templates?\/$/i.test(dir)) {
      skip("template");
      continue;
    }
    // Files of this skill, minus any nested skill folder.
    const own = files.filter((f) => f.path.startsWith(dir) && !skillDirs.some((d) => d !== dir && d.startsWith(dir) && f.path.startsWith(d)));
    const size = own.reduce((n, f) => n + f.data.length, 0);
    if (own.length > MAX_FILES || size > MAX_SKILL_BYTES) {
      skip("too large");
      continue;
    }
    const md = decode(own.find((f) => f.path === `${dir}SKILL.md`)!.data);
    const fm = frontmatter(md);
    const slug = (fm.name ?? "").toLowerCase().match(/^[a-z0-9][a-z0-9-]{0,63}$/)?.[0] ?? dir.split("/").at(-2)?.toLowerCase().replace(/[^a-z0-9-]/g, "-");
    if (!slug || !fm.description || fm.description.length < 20) {
      skip("no name or description");
      continue;
    }
    // The skill folder's own LICENSE wins over the SKILL.md field, which wins over the repo's.
    const license = licenseIn(files, dir) ?? licenseFromField(fm.license) ?? repoLicense;
    // MIT, Apache and the like require the license text to travel with copies: when the folder has none, the repo's is installed too.
    const licenseFile = licenseFileIn(files, dir) ? undefined : licenseFileIn(files, "")?.path;
    if (!allowed(license)) {
      skip("license");
      continue;
    }
    const texts = own.filter((f) => f.data.length < 512 * 1024 && !binary(f.data)).map((f) => ({ path: f.path.slice(dir.length), text: decode(f.data) }));
    const signals = scanSkill(texts);
    rows.push({
      name: `skill/${owner}/${repo}/${slug}`.toLowerCase(),
      type: "skill" as const,
      title: humanize(slug),
      description: fm.description.slice(0, 1000),
      version: commit.slice(0, 7),
      repoUrl: `https://github.com/${owner}/${repo}`,
      websiteUrl: `https://github.com/${owner}/${repo}/tree/${commit}/${dir}`,
      kinds: [],
      status: "active",
      source: "github",
      content: { kind: "skill" as const, repo: `${owner}/${repo}`, commit, dir: dir.replace(/\/$/, ""), files: own.map((f) => ({ path: f.path.slice(dir.length), size: f.data.length })), ...(licenseFile && { licenseFile }) },
      license,
      registryUpdatedAt: new Date(own[0].mtime || Date.now()),
      firstSeenAt: new Date(),
      ownerName: owner,
      icon: icon?.path ?? null,
      iconHash: icon?.hash ?? null,
      iconSource: icon ? "github" : null,
      iconCheckedAt: new Date(),
      readmeMd: md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, ""), // shown as the description on the detail page
      readmeFetchedAt: new Date(),
      category: classifySkill(slug, fm.description),
      listed: true,
      featured: !src.person && !src.community,
      signals,
      ...signalSummary(signals),
      stars: count,
      installs: installs?.get(slug) ?? null,
      // Installs are the skill's own number, so they separate skills of one repo; stars are the repo's.
      popularity: popularityScore({ stars: count, downloads: installs?.get(slug) ?? null, updatedAt: new Date(own[0].mtime || Date.now()), domainVerified: false }),
    });
  }

  const unique = [...new Map(rows.map((r) => [r.name, r])).values()];
  if (unique.length)
    await db
      .insert(items)
      .values(unique)
      .onConflictDoUpdate({
        target: items.name,
        set: {
          title: sql`excluded.title`,
          description: sql`excluded.description`,
          version: sql`excluded.version`,
          websiteUrl: sql`excluded.website_url`,
          featured: sql`excluded.featured`,
          status: sql`excluded.status`,
          content: sql`excluded.content`,
          license: sql`excluded.license`,
          registryUpdatedAt: sql`excluded.registry_updated_at`,
          icon: sql`case when ${items.iconSource} = 'upload' then ${items.icon} else excluded.icon end`,
          iconHash: sql`case when ${items.iconSource} = 'upload' then ${items.iconHash} else excluded.icon_hash end`,
          iconSource: sql`case when ${items.iconSource} = 'upload' then ${items.iconSource} else excluded.icon_source end`,
          readmeMd: sql`excluded.readme_md`,
          readmeFetchedAt: sql`excluded.readme_fetched_at`,
          category: sql`case when ${items.categorySource} = 'manual' then ${items.category} else excluded.category end`,
          signals: sql`excluded.signals`,
          signalCount: sql`excluded.signal_count`,
          signalLevel: sql`excluded.signal_level`,
          stars: sql`coalesce(excluded.stars, ${items.stars})`,
          installs: sql`coalesce(excluded.installs, ${items.installs})`,
          // Stars or installs unknown this run (rate limited, no token): keep the stored score.
          popularity: sql`case when excluded.stars is null or (excluded.installs is null and ${items.installs} is not null) then ${items.popularity} else excluded.popularity end`,
        },
      });
  // Skills removed from the repo (or no longer licensed) leave the catalog.
  const prefix = `skill/${owner}/${repo}/`.toLowerCase();
  await db
    .update(items)
    .set({ status: "deleted" })
    .where(and(like(items.name, `${prefix.replace(/[\\%_]/g, "\\$&")}%`), unique.length ? notInArray(items.name, unique.map((r) => r.name)) : undefined));
  return { repo: src.repo, commit: commit.slice(0, 7), imported: unique.length, skipped };
}

