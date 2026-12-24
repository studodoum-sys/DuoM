// Every release of an npm or PyPI package with the moment it came out.
import { z } from "zod";
import type { PackageType } from "./package-fetch.ts";
import type { Release } from "./release-signs.ts";

const get = (url: string, accept = "application/json") =>
  fetch(url, { headers: { "user-agent": "duom", accept }, signal: AbortSignal.timeout(30_000) }).then((r): Promise<unknown> | null => (r.ok ? r.json() : null)).catch(() => null);
const npmUrl = (id: string) => `https://registry.npmjs.org/${id.replace("/", "%2F")}`;
const Npm = z.object({ versions: z.record(z.string(), z.unknown()), time: z.record(z.string(), z.string()) });
const Pypi = z.object({ releases: z.record(z.string(), z.array(z.object({ upload_time_iso_8601: z.string() }))) });
const Modified = z.object({ modified: z.string() });

// null: no answer. since: an npm package that has not changed after it answers []; its short document says when it last
// changed, the long one, megabytes at times, is read only then. 0 asks for everything.
export async function releasesOf(type: PackageType, id: string, since: number): Promise<Release[] | null> {
  if (type === "npm") {
    const short = since ? Modified.safeParse(await get(npmUrl(id), "application/vnd.npm.install-v1+json")) : null;
    if (short?.success && Date.parse(short.data.modified) <= since) return [];
    const r = Npm.safeParse(await get(npmUrl(id)));
    return r.success ? Object.keys(r.data.versions).map((version) => ({ version, at: Date.parse(r.data.time[version] ?? "") })) : null;
  }
  const r = Pypi.safeParse(await get(`https://pypi.org/pypi/${encodeURIComponent(id)}/json`));
  return r.success ? Object.entries(r.data.releases).map(([version, files]) => ({ version, at: Date.parse(files[0]?.upload_time_iso_8601 ?? "") })) : null;
}
