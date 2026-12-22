// Which package and which two versions someone means, for lib/compare.ts.
import type { PackageType } from "./package-fetch.ts";
import type { Reading } from "./reading.ts";

export type PackageName = { type: PackageType; id: string; version?: string };

// "npm:tavily-mcp", "tavily-mcp@0.2.9", "pypi:mcp-server-fetch==1.0", or the package's page on npm or PyPI.
export function parsePackage(text: string): PackageName | null {
  const page = text.trim().match(/^https?:\/\/(?:www\.)?(npmjs\.com\/package|pypi\.org\/project)\/([^?#]+?)(?:\/(?:v\/)?([\d][^/?#]*))?\/?(?:[?#].*)?$/i);
  const [, kind, name, version] = page ?? text.trim().match(/^(?:(npm|pypi):)?(@?[^@=\s]+)(?:(?:@|==)(\S+))?$/i) ?? [];
  if (!name) return null;
  const type = /^pypi/i.test(kind ?? "") ? "pypi" : "npm";
  const valid = type === "npm" ? /^(@[\w~-][\w.~-]*\/)?[\w~-][\w.~-]*$/ : /^\w([\w.-]*\w)?$/;
  return name.length <= 214 && valid.test(name) && (!version || VERSION.test(version)) ? { type, id: name, ...(version && { version }) } : null;
}
export const compareHref = (p: PackageName, { from, to }: { from?: string; to?: string }) =>
  `/compare?${new URLSearchParams({ package: `${p.type}:${p.id}`, ...(from && { from }), ...(to && { to }) })}`;
export const VERSION = /^[\w.+!-]{1,80}$/;

export const PRE = /-|\d(a|b|rc|\.?dev)\d/i;

export type Versions = { latest: string; list: string[] };
// What to compare when nobody said: the newest release with the one before it.
export function pickVersions({ latest, list }: Versions, from?: string, to?: string) {
  const b = to && list.includes(to) ? to : latest;
  const older = list.slice(list.indexOf(b) + 1);
  return { to: b, from: from && list.includes(from) ? from : (older.find((v) => !PRE.test(v)) ?? older[0] ?? null) };
}

// Where one place found in the code ("dist/index.js:812") can be looked at, on the page of the file it was published in.
export function codeLink(r: Pick<Reading, "type" | "id" | "version" | "archive">, at: string): string | null {
  const m = at.match(/^(.+?):(\d+)(?::\d+)?$/);
  if (!m) return null;
  const path = m[1].split("/").map(encodeURIComponent).join("/");
  if (r.type === "npm") return `https://app.unpkg.com/${r.id}@${r.version}/files/${path}#L${m[2]}`;
  if (!r.archive) return null;
  // A source archive holds one folder with the archive's own name; the reading leaves it out.
  const folder = r.archive.endsWith(".tar.gz") ? `${r.archive.split("/").at(-1)?.slice(0, -".tar.gz".length)}/` : "";
  return `https://inspector.pypi.io/project/${r.id}/${r.version}/${r.archive}/${folder}${path}#line.${m[2]}`;
}
