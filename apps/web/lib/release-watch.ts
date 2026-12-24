// Watches the new releases of the most popular packages: each is compared with the release before it, and the few that
// changed the way hacked releases do are kept for a person to look at. Nothing here says a release is malicious.
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/client";
import { items } from "../db/schema.ts";
import { changesOf } from "./changes.ts";
import { getFile, putFile } from "./file-store.ts";
import type { ServerJson } from "./install-config.ts";
import { fetchPackage, type PackageType } from "./package-fetch.ts";
import { readPackage } from "./read-package.ts";
import { packagesOf, type Reading, savedReading, saveReading } from "./reading.ts";
import { ownPart, type Release, Sign, signsOf, stepsSince } from "./release-signs.ts";

const DAY = 864e5;
const YOUNG = 14 * DAY;
const get = (url: string, accept = "application/json") =>
  fetch(url, { headers: { "user-agent": "duom", accept }, signal: AbortSignal.timeout(30_000) }).then((r): Promise<unknown> | null => (r.ok ? r.json() : null)).catch(() => null);
const npmUrl = (id: string) => `https://registry.npmjs.org/${id.replace("/", "%2F")}`;
const Npm = z.object({ versions: z.record(z.string(), z.unknown()), time: z.record(z.string(), z.string()) });
const Pypi = z.object({ releases: z.record(z.string(), z.array(z.object({ upload_time_iso_8601: z.string() }))) });
const Modified = z.object({ modified: z.string() });

// null: no answer. The short npm document says when the package last changed; the long one, megabytes at times, is read only then.
async function releasesOf(type: PackageType, id: string, since: number): Promise<Release[] | null> {
  if (type === "npm") {
    const short = Modified.safeParse(await get(npmUrl(id), "application/vnd.npm.install-v1+json"));
    if (short.success && Date.parse(short.data.modified) <= since) return [];
    const r = Npm.safeParse(await get(npmUrl(id)));
    return r.success ? Object.keys(r.data.versions).map((version) => ({ version, at: Date.parse(r.data.time[version] ?? "") })) : null;
  }
  const r = Pypi.safeParse(await get(`https://pypi.org/pypi/${encodeURIComponent(id)}/json`));
  return r.success ? Object.entries(r.data.releases).map(([version, files]) => ({ version, at: Date.parse(files[0]?.upload_time_iso_8601 ?? "") })) : null;
}

async function youngDeps(type: PackageType, id: string, added: string[], at: number) {
  const out: string[] = [];
  for (const dep of added.filter((d) => !ownPart(id, d)).slice(0, 10)) {
    const all = await releasesOf(type, dep, 0);
    const born = Math.min(...(all ?? []).map((r) => r.at).filter(Number.isFinite));
    if (Number.isFinite(born) && at - born < YOUNG) out.push(dep);
  }
  return out;
}

async function readingOf(type: PackageType, id: string, version: string): Promise<Reading | null> {
  const saved = await savedReading(type, id, version);
  if (saved) return saved;
  const code = await fetchPackage(type, id, version);
  const r = code && (await readPackage(type, id, code));
  if (r) await saveReading(r).catch(() => {});
  return r;
}

const FILE = "releases.json";
const Found = z.object({ type: z.enum(["npm", "pypi"]), id: z.string(), from: z.string(), to: z.string(), at: z.string(), signs: z.array(Sign) });
const State = z.object({ since: z.string(), days: z.record(z.string(), z.object({ compared: z.number(), failed: z.number(), found: z.number() })), found: z.array(Found) });
export type WatchState = z.infer<typeof State>;
// A file that is there but cannot be read is an error, not an empty start: writing over it would lose what was found.
export async function watchState(): Promise<WatchState | null> {
  const file = await getFile(FILE);
  return file && State.parse(JSON.parse(new TextDecoder().decode(file)));
}

// The log of a public repository's workflow is public: it gets counts, never the names of packages.
export async function watchReleases(db: Db, minutes: number, top = 500) {
  const start = Date.now();
  const until = start + minutes * 60_000;
  const old = (await watchState()) ?? { since: new Date(start - DAY).toISOString(), days: {}, found: [] };
  const since = Date.parse(old.since);
  // Names only: the whole entries of a thousand servers are a megabyte, four times a day.
  const names = sql<ServerJson["packages"]>`(select jsonb_agg(jsonb_build_object('registryType', p->'registryType', 'identifier', p->'identifier')) from jsonb_array_elements(${items.serverJson}->'packages') p)`;
  const servers = await db.select({ packages: names }).from(items)
    .where(and(eq(items.type, "mcp"), isNull(items.hiddenAt), sql`${items.kinds} && array['npm', 'pypi']::text[]`)).orderBy(desc(items.popularity)).limit(top * 2);
  const packages = [...new Map(servers.flatMap((s) => packagesOf(s)).map((p) => [`${p.type}:${p.id}`, p])).values()].slice(0, top);
  const found: WatchState["found"] = [];
  const out = { packages: packages.length, reached: 0, compared: 0, failed: 0, found: 0 };
  let late = false;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (out.reached < packages.length && Date.now() < until) {
      const p = packages[out.reached++];
      const releases = await releasesOf(p.type, p.id, since);
      if (!releases) out.failed++;
      const steps = stepsSince(releases ?? [], since);
      for (const s of steps) {
        late ||= Date.now() > until;
        if (late) return;
        try {
          const [a, b] = [await readingOf(p.type, p.id, s.from), await readingOf(p.type, p.id, s.to)];
          if (!a || !b) {
            out.failed++;
            continue;
          }
          const x = changesOf(a, b);
          const signs = signsOf(x, await youngDeps(p.type, p.id, x.deps.added, s.at));
          out.compared++;
          if (signs.length) found.push({ type: p.type, id: p.id, from: s.from, to: s.to, at: new Date(s.at).toISOString(), signs: signs.slice(0, 12) });
        } catch {
          out.failed++; // one odd package must not end the run
        }
      }
    }
  }));
  const key = (f: WatchState["found"][number]) => `${f.type}:${f.id}@${f.to}`;
  const known = new Set(old.found.map(key));
  const fresh = found.filter((f) => !known.has(key(f)));
  out.found = fresh.length;
  const today = new Date(start).toISOString().slice(0, 10);
  const day = old.days[today] ?? { compared: 0, failed: 0, found: 0 };
  const next: WatchState = {
    // Out of time: the next run looks at the same days again, and what was read already is quick.
    // Ten minutes back: a registry shows a release a little after its time.
    since: !late && out.reached === packages.length ? new Date(start - 600_000).toISOString() : old.since,
    days: { ...old.days, [today]: { compared: day.compared + out.compared, failed: day.failed + out.failed, found: day.found + fresh.length } },
    found: [...fresh, ...old.found].slice(0, 1000),
  };
  await putFile(FILE, new TextEncoder().encode(JSON.stringify(next)), "application/json");
  return out;
}
