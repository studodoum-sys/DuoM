import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { itemPath } from "./catalog";
import { osvLevels, osvSoon } from "./code-scan";
import { looksTest } from "./derive";
import { askRelease } from "./latest";
import type { ServerJson } from "./install-config";
import { makerOnly, packageKey } from "./maker-advisories";
import { recentAt } from "./pin-choice";
import { noSuchVersion, releases as releasesOf } from "./pins";
import type { Signal } from "./signals";
import { SITE } from "./site";
import { within } from "./within";

// MCP servers already set up somewhere, matched to the catalog by package or remote address, for /api/v1/audit and the
// remote MCP server's check_servers. Keys are normalized the same way in packages/cli/src/mcp-config.mjs:
// npm:<name>, pypi:<name, _ as ->, oci:<image, no tag or docker.io/>, url:<host/path, no scheme, query or trailing />.
const KEY = /^(npm|pypi|oci|url):[\w@./:~+-]{1,300}$/;
const PINNED = /^\d+\.\d+\.\d+([-+][\w.-]+)?$/;
const MAX = 50;

// mcp_keys() and its index are in drizzle/0027: the same three conditions as the index, or Postgres reads every row (12 s).
const match = (keys: string[]) => {
  const wanted = sql`array[${sql.join(keys.map((k) => sql`${k}`), sql`, `)}]::text[]`;
  return sql`
  select i.name, i.title, i.version, i.signals, i.signal_level, i.popularity, x.k,
    (select jsonb_agg(jsonb_build_object('registryType', p->'registryType', 'identifier', p->'identifier', 'version', p->'version', 'needs', jsonb_path_query_array(p, '$.environmentVariables[*] ? (@.isRequired == true).name'))) from jsonb_array_elements(i.server_json->'packages') p) as packages from items i, unnest(mcp_keys(i.server_json)) x(k)
  where i.type = 'mcp' and i.hidden_at is null and i.status = 'active' and mcp_keys(i.server_json) && ${wanted} and x.k = any(${wanted})`;
};

// A remote server answers at /mcp and, for older tools, at /sse: the same server, of which the registry often lists one.
const otherAddress = (key: string) => (/^url:.*\/sse$/.test(key) ? key.replace(/sse$/, "mcp") : /^url:.*\/mcp$/.test(key) ? key.replace(/mcp$/, "sse") : null);
const packageOf = (key: string, version: string) => ({ package: { name: key.slice(key.indexOf(":") + 1), ecosystem: key.startsWith("npm:") ? ("npm" as const) : ("PyPI" as const) }, version });

type Row = { name: string; title: string; version: string; signals: Signal[]; signal_level: string | null; popularity: number; k: string; packages: (NonNullable<ServerJson["packages"]>[number] & { needs?: string[] })[] | null };

// The version of the package that was asked about: a registry entry has a number of its own, which npm or PyPI may not have.
function versionOf(r: Row, key: string) {
  return /^(npm|pypi):/.test(key) ? (packageIn(r, key)?.version ?? null) : r.version;
}
function packageIn(r: Row, key: string) {
  const type = key.startsWith("npm:") ? "npm" : "pypi";
  const wanted = packageKey(type, key.slice(type.length + 1));
  return r.packages?.find((p) => p.registryType === type && packageKey(type, p.identifier) === wanted);
}

// connecting: someone looks at the answer to see why a server does not start, so a version nobody published is worth a long list.
export async function auditServers(servers: { key?: unknown; version?: unknown }[], connecting = false) {
  const asked = servers
    .slice(0, MAX)
    .map((x) => ({ key: String(x?.key ?? ""), version: typeof x?.version === "string" && PINNED.test(x.version) ? x.version : undefined }));
  const keys = [...new Set(asked.map((x) => x.key).filter((k) => KEY.test(k)))];
  const packages = keys.filter((k) => /^(npm|pypi):/.test(k));
  const releasing = Promise.all(packages.map((k) => askRelease(k.startsWith("npm:") ? "npm" : "pypi", k.slice(k.indexOf(":") + 1), 2500)));

  const db = await getDb();
  // Answers match questions by position, so a key DuoM can't read gets an empty answer instead of being left out.
  const rows = keys.length ? ((await db.execute(match([...keys, ...keys.flatMap((k) => otherAddress(k) ?? [])]))) as unknown as { rows: Row[] }).rows : [];
  // A package listed by several registry entries: the most popular one stands for it.
  const best = new Map<string, Row>();
  // A test entry pointing at the same package or address ("Enrich Probe (test entry)" on example.com) never stands for it.
  for (const r of rows) if (looksTest(r.name, r.title)) continue; else if (r.popularity > (best.get(r.k)?.popularity ?? -1)) best.set(r.k, r);

  const listed = (key: string) => best.get(key) ?? best.get(otherAddress(key) ?? "");
  const releases = await releasing;
  const release = new Map(packages.map((k, i) => { const r = releases[i]; return [k, r === "gone" ? null : r]; }));
  const noPackage = new Set(packages.filter((_, i) => releases[i] === "gone"));
  const absent = Promise.all(asked.map(({ key, version }) => {
    const newest = release.get(key);
    const known = listed(key);
    return connecting && !!newest && !!version && /^[\d.]+$/.test(version) && version !== newest.version && !(known && versionOf(known, key) === version) && noSuchVersion(key, version);
  }));

  // Only names go to npm and PyPI, never the pinned version. A list that takes too long is left out: the next check finds it cached.
  const dating = Promise.all(asked.map((x) => {
    if (!x.version || !release.has(x.key)) return null;
    const list = async () => {
      const data = await within(2500, releasesOf(x.key.startsWith("npm:") ? "npm" : "pypi", x.key.slice(x.key.indexOf(":") + 1)));
      return data?.recent ?? null;
    };
    return recentAt(x.version, release.get(x.key) ?? null, list).catch(() => null);
  }));

  // The exact version someone runs can differ from the one DuoM checked, so pinned npm and PyPI versions go to OSV as well.
  // So does the newest release of a package DuoM doesn't list: with no version pinned, that is what runs.
  const queries = asked.flatMap((x, i) => {
    const version = x.version ?? (listed(x.key) ? undefined : release.get(x.key)?.version);
    return version && release.has(x.key) ? [{ i, q: packageOf(x.key, version) }] : [];
  });
  const vulns = await osvSoon(queries.map((p) => p.q));
  // Every advisory an answer names: the ones above and those in the catalog's own signals.
  const named = asked.map((x) => (listed(x.key)?.signals ?? []).flatMap((s): string[] => s.evidence.match(/\bGHSA-[\w-]+/g) ?? []));
  queries.forEach((p, j) => named[p.i].push(...(vulns[j] ?? [])));
  const [levels, dates, only, noVersion] = await Promise.all([osvLevels(vulns, 3000), dating, makerOnly(named.flat()), absent]);
  const vulnOf = new Map(queries.map((p, j) => [p.i, { vulns: vulns[j], vulnLevel: vulns[j]?.length ? (levels[j] ?? "high") : null }]));
  const unasked = { vulns: null, vulnLevel: null };

  return asked.map((x, i) => {
    const r = listed(x.key);
    const recent = dates[i];
    const newest = release.get(x.key);
    const found = vulnOf.get(i) ?? unasked;
    const mine = [...only].filter(([id]) => named[i].includes(id));
    return {
      key: x.key,
      version: x.version ?? null,
      // Why it cannot start: npm or PyPI does not have the package, or not that version of it.
      gone: noPackage.has(x.key) ? "package" : noVersion[i] ? "version" : null,
      // vulns null: not asked (no pinned version), or OSV did not answer and DuoM knows nothing itself. vulnLevel: the worst published severity among them.
      ...(x.version ? found : unasked),
      // The advisories named here that only the package's maker has published so far, and when: OSV has none of them yet.
      makerOnly: mine.map(([id]) => id),
      makerSince: Object.fromEntries(mine),
      // When the pinned version came out, only while DuoM would still wait before it recommends one that new.
      recent: recent ? new Date(recent).toISOString() : null,
      // The package's newest release. withdrawn: its maker marked it as no longer to be used (deprecated, yanked).
      // Its vulns are asked only when nothing is pinned and DuoM doesn't list the package.
      release: newest ? { version: newest.version, withdrawn: newest.withdrawn, ...(x.version ? unasked : found) } : null,
      item: r
        ? { name: r.name, title: r.title, version: versionOf(r, x.key), level: r.signal_level, needs: packageIn(r, x.key)?.needs ?? [], address: r.k !== x.key ? r.k : null, url: `${SITE}${itemPath(r.name, "mcp")}`, signals: r.signals.map(({ ruleId, severity, message, evidence }) => ({ ruleId, severity, message, evidence })) }
        : null,
    };
  });
}
