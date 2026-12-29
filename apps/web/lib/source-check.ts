// For packages without a signature DuoM looks itself whether their code is in the public source: it fetches both and
// compares them (lib/source-match.ts). Nothing of either is run. The nightly job calls this; lib/origin.ts keeps the answers.
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/client";
import { items } from "../db/schema.ts";
import { PINNED } from "./code-scan.ts";
import { untar } from "./content/tar.ts";
import type { ServerJson } from "./install-config.ts";
import { type Found, savedOrigin, saveOrigin } from "./origin.ts";
import { fetchPackage, type PackageType } from "./package-fetch.ts";
import { queue } from "./queue.ts";
import { packagesOf } from "./reading.ts";
import { matchSource, type Text } from "./source-match.ts";
import { repoId } from "./verify.ts";
import { within } from "./within.ts";

const MB = 1024 * 1024;
const HEADERS = { "user-agent": "duom" };
const inTurn = queue(); // unpacking and comparing: all CPU work, and up to 400 MB each
const ask = async (url: string, headers: Record<string, string> = HEADERS): Promise<{ status: number; body: unknown } | null> =>
  within(20_000, fetch(url, { headers, signal: AbortSignal.timeout(20_000) }).then(async (r) => ({ status: r.status, body: r.ok ? await r.json() : null })).catch(() => null));
const github = (path: string) => ask(`https://api.github.com/repos/${path}`, { ...HEADERS, ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) });

const NpmList = z.object({ time: z.record(z.string(), z.string()), versions: z.record(z.string(), z.object({ gitHead: z.string().optional().catch(undefined), dist: z.object({ attestations: z.unknown().optional() }) })) });
const PypiFiles = z.object({ urls: z.array(z.object({ upload_time_iso_8601: z.string() })).min(1) });
const Commits = z.array(z.object({ sha: z.string() })).min(1);
const Compared = z.object({ status: z.enum(["behind", "identical", "ahead", "diverged"]) });

// The tags a release usually gets.
export const tagsOf = (id: string, version: string) => {
  const short = id.split("/").pop() ?? id;
  return [`v${version}`, version, `${id}@${version}`, `${short}@${version}`, `${short}-v${version}`, `${short}/v${version}`];
};

// Where the source of this version may be, the surest place first. A commit the package names itself counts only when it is
// part of the repository's main line: GitHub also answers for commits of anybody's fork under the repository's address.
async function* places(repo: string, id: string, version: string, at: number, head: string | undefined) {
  for (const tag of tagsOf(id, version)) yield `refs/tags/${tag}`;
  if (head && /^[0-9a-f]{40}$/.test(head)) {
    const said = Compared.safeParse((await github(`${repo}/compare/HEAD...${head}?per_page=1`))?.body).data?.status;
    if (said === "behind" || said === "identical") yield head;
  }
  const then = Commits.safeParse((await github(`${repo}/commits?per_page=1&until=${new Date(at + 86_400_000).toISOString()}`))?.body).data?.[0].sha;
  if (then && then !== head) yield then;
}

// Stops at the limit instead of fetching a repository of 1.5 GB first: GitHub does not say the size beforehand. null: too large.
async function upTo(max: number, res: Response) {
  const reader = res.body?.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (let part = await reader?.read(); reader && part && !part.done; part = await reader.read()) {
    if ((size += part.value.length) > max) {
      reader.cancel().catch(() => {});
      return null;
    }
    parts.push(part.value);
  }
  return Buffer.concat(parts);
}

// "none": no such place. "large": over the limits. "failed": no answer, so this version is asked about again another night.
async function sourceAt(repo: string, ref: string): Promise<Text[] | "none" | "large" | "failed"> {
  const res = await fetch(`https://codeload.github.com/${repo}/tar.gz/${ref.split("/").map(encodeURIComponent).join("/")}`, { headers: HEADERS, signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!res?.ok) return res?.status === 404 ? "none" : "failed";
  const gz = await upTo(80 * MB, res).catch(() => undefined);
  if (!gz) return gz === null ? "large" : "failed";
  const text = new TextDecoder();
  return inTurn(async () => untar(gz, 400 * MB).files
    .filter((f) => /\.([cm]?[jt]sx?|py|pth|json)$/.test(f.path) && f.data.length < 5 * MB && !/\/node_modules\//.test(f.path))
    .map((f) => ({ path: f.path.replace(/^[^/]+\//, ""), text: text.decode(f.data) }))).catch(() => "large");
}

// matchSource keeps its own time limit: one file made for it can keep a compiler busy for ever. The version goes along
// because a build may write it into the code.
const compare = (type: PackageType, version: string, code: Text[], source: Text[]) =>
  matchSource(type, [...code, { path: "package.json", text: JSON.stringify({ version }) }], source, 40_000);

// null: no answer from somewhere, ask again. "signed": it has a signature, which says more.
export async function compareWithSource(type: PackageType, id: string, version: string, repo: string): Promise<Found | "signed" | null> {
  const name = type === "npm" ? id.replace("/", "%2F") : encodeURIComponent(id);
  const about = (await ask(type === "npm" ? `https://registry.npmjs.org/${name}` : `https://pypi.org/pypi/${name}/${encodeURIComponent(version)}/json`))?.body;
  const npm = type === "npm" ? NpmList.safeParse(about).data : undefined;
  const release = npm?.versions[version];
  if (release?.dist.attestations) return "signed";
  const at = Date.parse((npm ? npm.time[version] : PypiFiles.safeParse(about).data?.urls[0].upload_time_iso_8601) ?? "");
  const code = at ? await fetchPackage(type, id, version) : null;
  if (!code) return null;
  let best: Found = { repo: `https://github.com/${repo}`, at, ref: null, files: 0, same: 0, other: [] };
  for await (const ref of places(repo, id, version, at, release?.gitHead)) {
    const source = await sourceAt(repo, ref);
    if (source === "failed") return null;
    if (source === "none") continue;
    if (source === "large") break; // at any other place too
    const m = await inTurn(() => compare(type, version, code.files, source));
    if (!best.ref || m.same > best.same) best = { ...best, ref, files: m.files, same: m.same, other: m.other.slice(0, 20) };
    if (m.files && m.same === m.files) break;
  }
  return best;
}

// The servers that nothing but this comparison is missing for (no risk signal, code read), the most popular first. days: only
// the ones whose code was read in the last days, so the database does not send the whole list every night.
export async function refreshOrigins(db: Db, minutes: number, days: number | null, limit = 100_000) {
  const until = Date.now() + minutes * 60_000;
  const packages = sql<ServerJson["packages"]>`(select jsonb_agg(jsonb_build_object('registryType', p->'registryType', 'identifier', p->'identifier', 'version', p->'version')) from jsonb_array_elements(${items.serverJson}->'packages') p)`;
  const rows = await db.select({ name: items.name, packages, repoUrl: items.repoUrl }).from(items)
    .where(and(eq(items.type, "mcp"), isNull(items.hiddenAt), eq(items.signalCount, 0), eq(items.codeRead, true), eq(items.codeCheckedVersion, items.version), sql`${items.repoUrl} like 'https://github.com/%'`,
      sql`${items.kinds} && array['npm', 'pypi']::text[]`, days ? sql`${items.codeCheckedAt} > now() - make_interval(days => ${days})` : undefined))
    .orderBy(desc(items.popularity)).limit(limit);
  const out = { servers: rows.length, had: 0, signed: 0, same: 0, other: 0, noSource: 0, failed: 0, reached: 0 };
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < rows.length && Date.now() < until) {
      const r = rows[i++];
      out.reached = i;
      const [p, ...more] = packagesOf({ packages: r.packages });
      const repo = repoId(r.repoUrl);
      if (!p?.version || more.length || !repo || !PINNED.test(p.version)) continue;
      try {
        if (await savedOrigin(p.type, p.id, p.version)) {
          out.had++;
          continue;
        }
        const found = await compareWithSource(p.type, p.id, p.version, repo);
        if (found === "signed") out.signed++;
        else if (!found) out.failed++;
        else {
          await saveOrigin(p.type, p.id, p.version, found);
          out[!found.ref ? "noSource" : found.files && found.same === found.files ? "same" : "other"]++;
        }
      } catch (e) {
        out.failed++;
        console.warn(`${p.type}:${p.id}@${p.version} could not be compared: ${String(e).slice(0, 200)}`);
      }
    }
  }));
  return out;
}
