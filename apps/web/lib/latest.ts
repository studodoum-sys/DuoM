import { cacheLife } from "next/cache";
import { newerOf, repoVersionOf } from "./code-scan";

// The newest version on npm or PyPI, when it is newer than the one the MCP Registry lists: makers often publish the
// package and forget the registry, so installs get an old version. null: nothing newer, or it could not be looked up.
export async function newerRelease(type: string, id: string, listed: string) {
  "use cache";
  const url = type === "npm" ? `https://registry.npmjs.org/${id.replace("/", "%2F")}/latest` : `https://pypi.org/pypi/${encodeURIComponent(id)}/json`;
  // The page waits for this: give up after 2 seconds, and ask again in a few minutes rather than hours.
  const j: unknown = await fetch(url, { headers: { "user-agent": "duom" }, signal: AbortSignal.timeout(2000) })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  if (j) cacheLife("hours");
  else cacheLife("minutes");
  return newerOf(j, listed);
}

// The version the repo's own server.json names, when it is newer than the registry's and already released.
// raw: the repo folder's raw.githubusercontent.com base (readmeBase). null: none, or it could not be read.
export async function repoServerVersion(raw: string, identifier: string, listed: string, released: string) {
  "use cache";
  const j: unknown = await fetch(`${raw}server.json`, { headers: { "user-agent": "duom" }, signal: AbortSignal.timeout(2000) })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  if (j) cacheLife("hours");
  else cacheLife("minutes");
  return repoVersionOf(j, identifier, listed, released);
}
