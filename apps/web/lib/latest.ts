import { cacheLife } from "next/cache";
import { newerOf, RELEASE, repoVersionOf } from "./code-scan";
import { publishedAt } from "./releases";
import { within } from "./within";

// The newest release on npm or PyPI, when it came out and whether its maker withdrew it. null: it could not be looked up within ms.
export async function fetchRelease(type: string, id: string, ms: number) {
  const r = await askRelease(type, id, ms);
  return r === "gone" ? null : r;
}

// The same, telling a name that npm or PyPI does not have ("gone") from a question that got no answer (null).
export async function askRelease(type: string, id: string, ms: number) {
  const url = type === "npm" ? `https://registry.npmjs.org/${id.replace("/", "%2F")}/latest` : `https://pypi.org/pypi/${encodeURIComponent(id)}/json`;
  const j: unknown = await within(ms, fetch(url, { headers: { "user-agent": "duom" }, signal: AbortSignal.timeout(ms) })
    .then((r) => (r.ok ? r.json() : r.status === 404 ? "gone" : null))
    .catch(() => null));
  if (j === "gone") return j;
  const r = RELEASE.safeParse(j && typeof j === "object" && "info" in j ? j.info : j);
  return r.success ? { version: r.data.version, withdrawn: !!r.data.deprecated || !!r.data.yanked, at: publishedAt(j) } : null;
}

async function release(type: string, id: string) {
  "use cache";
  // The page waits for this: give up after 2 seconds, and ask again in a few minutes rather than hours.
  const r = await fetchRelease(type, id, 2000);
  if (r) cacheLife("hours");
  else cacheLife("minutes");
  return r;
}

// The newest version on npm or PyPI, when it is newer than the one the MCP Registry lists: makers often publish the
// package and forget the registry, so installs get an old version. null: nothing newer, or it could not be looked up.
export async function newerRelease(type: string, id: string, listed: string) {
  const r = await release(type, id);
  return r && newerOf({ version: r.version, deprecated: r.withdrawn || undefined }, listed);
}

// The newest release that its maker has not withdrawn. null: withdrawn, or it could not be looked up. Not cached on its
// own: its caller (checkedServers) is, and hundreds of nested cache entries at once never finished.
export async function releaseVersion(type: string, id: string) {
  const r = await fetchRelease(type, id, 5000);
  return r && !r.withdrawn ? r.version : null;
}

// The version the repo's own server.json names, when it is newer than the registry's and already released.
// raw: the repo folder's raw.githubusercontent.com base (readmeBase). null: none, or it could not be read.
export async function repoServerVersion(raw: string, identifier: string, listed: string, released: string) {
  "use cache";
  const j: unknown = await within(2000, fetch(`${raw}server.json`, { headers: { "user-agent": "duom" }, signal: AbortSignal.timeout(2000) })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null));
  if (j) cacheLife("hours");
  else cacheLife("minutes");
  return repoVersionOf(j, identifier, listed, released);
}
