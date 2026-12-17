import { cacheLife } from "next/cache";
import { newerOf } from "./code-scan";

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
