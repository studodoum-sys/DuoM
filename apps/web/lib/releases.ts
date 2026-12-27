// Every release of an npm or PyPI package with the moment it came out.
import { z } from "zod";
import type { PackageType } from "./package-fetch.ts";
import type { Release } from "./release-signs.ts";

// The longest lists are 30 MB (next) and 80 MB (renovate), and take five times that in memory once parsed. Six named in one
// request took the 1 GB server to its limit, so a list is read up to a size and three at a time, over all requests.
const LIST = 40_000_000;
export async function capped(res: Response, max = LIST): Promise<unknown> {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = res.body?.getReader();
  for (let part = await reader?.read(); reader && part?.value; part = await reader.read()) {
    size += part.value.length;
    if (size > max) {
      reader.cancel().catch(() => {});
      return null;
    }
    parts.push(part.value);
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString("utf8"));
  } catch {
    return null;
  }
}
const lanes: Promise<unknown>[] = [Promise.resolve(), Promise.resolve(), Promise.resolve()];
let turn = 0;
export function inTurn<T>(run: () => Promise<T>): Promise<T> {
  const i = turn++ % lanes.length;
  const mine = lanes[i].then(run);
  lanes[i] = mine.catch(() => {});
  return mine;
}
const get = (url: string, accept = "application/json") =>
  inTurn(() => fetch(url, { headers: { "user-agent": "duom", accept }, signal: AbortSignal.timeout(30_000) }).then((r) => (r.ok ? capped(r) : null)).catch(() => null));
const npmUrl = (id: string) => `https://registry.npmjs.org/${id.replace("/", "%2F")}`;
const Npm = z.object({ versions: z.record(z.string(), z.object({ deprecated: z.unknown().optional() })), time: z.record(z.string(), z.string()), "dist-tags": z.object({ latest: z.string().optional() }).optional() });
const Pypi = z.object({ info: z.object({ version: z.string() }), releases: z.record(z.string(), z.array(z.object({ upload_time_iso_8601: z.string(), yanked: z.boolean().nullish() }))) });
const Modified = z.object({ modified: z.string() });

// When the release in npm's or PyPI's short answer came out. null: the answer does not say.
// shortcut: npm says it only in the name of the upload, which it does not document (right for 23 of 23 packages, 2026-12-27). If it goes, take the date from releasesOf.
const Upload = z.object({ _npmOperationalInternal: z.object({ tmp: z.string() }) }).transform((x) => Number(/_(\d{13})_/.exec(x._npmOperationalInternal.tmp)?.[1]));
const Files = z.object({ urls: z.array(z.object({ upload_time_iso_8601: z.string() })) }).transform((x) => Date.parse(x.urls[0]?.upload_time_iso_8601 ?? ""));
export function publishedAt(answer: unknown): number | null {
  const at = z.union([Upload, Files]).safeParse(answer).data;
  return at && Number.isFinite(at) ? at : null;
}

// null: no answer. since: an npm package that has not changed after it answers []; its short document says when it last
// changed, the long one, megabytes at times, is read only then. 0 asks for everything.
export async function releasesOf(type: PackageType, id: string, since: number): Promise<Release[] | null> {
  if (type === "npm") {
    const short = since ? Modified.safeParse(await get(npmUrl(id), "application/vnd.npm.install-v1+json")) : null;
    if (short?.success && Date.parse(short.data.modified) <= since) return [];
    const r = Npm.safeParse(await get(npmUrl(id)));
    return r.success ? Object.entries(r.data.versions).map(([version, v]) => ({ version, at: Date.parse(r.data.time[version] ?? ""), latest: version === r.data["dist-tags"]?.latest, withdrawn: !!v.deprecated })) : null;
  }
  const r = Pypi.safeParse(await get(`https://pypi.org/pypi/${encodeURIComponent(id)}/json`));
  return r.success ? Object.entries(r.data.releases).map(([version, files]) => ({ version, at: Date.parse(files[0]?.upload_time_iso_8601 ?? ""), latest: version === r.data.info.version, withdrawn: files.some((f) => f.yanked) })) : null;
}
