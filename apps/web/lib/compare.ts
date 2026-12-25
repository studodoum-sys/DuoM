// Two versions of one npm or PyPI package, side by side: for /compare and /api/v1/changes. Any package can be asked for.
// Versions the nightly job has not read are read here, one at a time and only up to a size this server can take.
import { cacheLife } from "next/cache";
import { z } from "zod";
import { type Changes, changesOf } from "./changes";
import { fetchPackage, type PackageType } from "./package-fetch";
import { type Reading, savedReading } from "./reading";
import { capped, inTurn } from "./releases";
import { PRE, type Versions } from "./versions";
import { within } from "./within";

const NPM = { accept: "application/vnd.npm.install-v1+json" };
const PYPI = { accept: "application/vnd.pypi.simple.v1+json" };
const NpmVersions = z.object({ "dist-tags": z.object({ latest: z.string() }), versions: z.record(z.string(), z.unknown()) }).transform((d) => ({ latest: d["dist-tags"].latest, all: Object.keys(d.versions) }));
const PypiVersions = z.object({ versions: z.array(z.string()).min(1) }).transform((d) => ({ latest: d.versions.findLast((v) => !PRE.test(v)) ?? d.versions[d.versions.length - 1], all: d.versions }));

// Newest first. null: no such package, or npm or PyPI did not answer.
export async function versionsOf(type: PackageType, id: string): Promise<Versions | null> {
  "use cache";
  cacheLife("minutes");
  const url = type === "npm" ? `https://registry.npmjs.org/${id.replace("/", "%2F")}` : `https://pypi.org/simple/${encodeURIComponent(id)}/`;
  const j = await within(10_000, inTurn(() => fetch(url, { headers: { "user-agent": "duom", ...(type === "npm" ? NPM : PYPI) }, signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? capped(r) : null)).catch(() => null)));
  const r = (type === "npm" ? NpmVersions : PypiVersions).safeParse(j);
  return r.success ? { latest: r.data.latest, list: r.data.all.slice(-300).reverse() } : null;
}

const TARBALL = 6_000_000;
const UNPACKED = 40_000_000;
const CODE = 6_000_000;
const ONE_FILE = 2_500_000;
const LINE = 6; // three visitors: each comparison reads two versions, one after the other
// How many of them one address may ask for, on the page and through the API together.
export const READS_A_MINUTE = 10;
let line: Promise<unknown> = Promise.resolve();
let waiting = 0;
// While one file is read nobody else is served, so it gets far less time here than in the nightly job.
const LIMITS = { file: 10_000, all: 45_000 };
// Versions that ran out of it: asking again must not cost it again.
const tooSlow = new Set<string>();

// "large": too much code to read here, or the version could not be downloaded. "busy": others are being read, or this
// visitor asked for many. mayRead is asked only when there is something to read.
// shortcut: the queue is per instance and in memory (two instances at most); give reading its own service if it is ever long.
async function readingOf(type: PackageType, id: string, version: string, mayRead: () => boolean): Promise<Reading | "large" | "busy"> {
  const saved = await savedReading(type, id, version);
  if (saved) return saved;
  if (process.env.VERCEL || waiting >= LINE || !mayRead()) return "busy"; // Vercel: its free CPU hours run out
  const key = `${type}:${id}@${version}`;
  if (tooSlow.has(key)) return "large";
  waiting++;
  const job = line.then(async () => {
    const code = await fetchPackage(type, id, version, { tarball: TARBALL, unpacked: UNPACKED });
    const sizes = code?.files.map((f) => f.text.length) ?? [];
    if (!code || Math.max(0, ...sizes) > ONE_FILE || sizes.reduce((a, b) => a + b, 0) > CODE) return "large" as const;
    const [{ readPackage }, { saveReading }] = await Promise.all([import("./read-package"), import("./reading")]);
    const r = await readPackage(type, id, code, LIMITS).catch((e: unknown) => {
      if (tooSlow.size > 1000) tooSlow.clear();
      tooSlow.add(key);
      throw e;
    });
    await saveReading(r).catch(() => {}); // kept for the next visitor; this one has their answer either way
    return r;
  });
  line = job.catch(() => {});
  try {
    return await job;
  } catch {
    return "large";
  } finally {
    waiting--;
  }
}

export type Compared = { a: Reading; b: Reading; changes: Changes };
export async function compare(type: PackageType, id: string, from: string, to: string, mayRead: () => boolean): Promise<Compared | "large" | "busy"> {
  const [a, b] = await Promise.all([readingOf(type, id, from, mayRead), readingOf(type, id, to, mayRead)]);
  for (const x of ["busy", "large"] as const) if (a === x || b === x) return x;
  return typeof a === "string" || typeof b === "string" ? "large" : { a, b, changes: changesOf(a, b) };
}
