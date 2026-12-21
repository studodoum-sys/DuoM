import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { itemPath } from "./catalog";
import { osvBatch, osvLevels } from "./code-scan";
import { looksTest } from "./derive";
import type { Signal } from "./signals";
import { SITE } from "./site";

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
  select i.name, i.title, i.version, i.signals, i.signal_level, i.popularity, x.k from items i, unnest(mcp_keys(i.server_json)) x(k)
  where i.type = 'mcp' and i.hidden_at is null and i.status = 'active' and mcp_keys(i.server_json) && ${wanted} and x.k = any(${wanted})`;
};

type Row = { name: string; title: string; version: string; signals: Signal[]; signal_level: string | null; popularity: number; k: string };

export async function auditServers(servers: { key?: unknown; version?: unknown }[]) {
  const asked = servers
    .slice(0, MAX)
    .map((x) => ({ key: String(x?.key ?? ""), version: typeof x?.version === "string" && PINNED.test(x.version) ? x.version : undefined }));
  const keys = [...new Set(asked.map((x) => x.key).filter((k) => KEY.test(k)))];

  const db = await getDb();
  // Answers match questions by position, so a key DuoM can't read gets an empty answer instead of being left out.
  const rows = keys.length ? ((await db.execute(match(keys))) as unknown as { rows: Row[] }).rows : [];
  // A package listed by several registry entries: the most popular one stands for it.
  const best = new Map<string, Row>();
  // A test entry pointing at the same package or address ("Enrich Probe (test entry)" on example.com) never stands for it.
  for (const r of rows) if (looksTest(r.name, r.title)) continue; else if (r.popularity > (best.get(r.k)?.popularity ?? -1)) best.set(r.k, r);

  // The exact version someone runs can differ from the one DuoM checked, so pinned npm and PyPI versions go to OSV as well.
  const pinned = asked.flatMap((x, i) => (x.version && KEY.test(x.key) && /^(npm|pypi):/.test(x.key) ? [{ i, q: { package: { name: x.key.slice(x.key.indexOf(":") + 1), ecosystem: x.key.startsWith("npm:") ? ("npm" as const) : ("PyPI" as const) }, version: x.version } }] : []));
  const vulns = await osvBatch(pinned.map((p) => p.q)).catch(() => pinned.map(() => null));
  const levels = await osvLevels(vulns);
  const vulnOf = new Map(pinned.map((p, j) => [p.i, { ids: vulns[j], level: vulns[j]?.length ? (levels[j] ?? "high") : null }]));

  return asked.map((x, i) => {
    const r = best.get(x.key);
    return {
      key: x.key,
      version: x.version ?? null,
      vulns: vulnOf.get(i)?.ids ?? null, // null: not asked (no pinned version) or OSV did not answer
      vulnLevel: vulnOf.get(i)?.level ?? null, // the worst published severity among them
      item: r
        ? { name: r.name, title: r.title, version: r.version, level: r.signal_level, url: `${SITE}${itemPath(r.name, "mcp")}`, signals: r.signals.map(({ ruleId, severity, message, evidence }) => ({ ruleId, severity, message, evidence })) }
        : null,
    };
  });
}
