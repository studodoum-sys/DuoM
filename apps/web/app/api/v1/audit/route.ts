import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { badRequest, guard, ok } from "@/lib/api-guard";
import { itemPath } from "@/lib/catalog";
import { osvBatch } from "@/lib/code-scan";
import { CHECK_FROM, count } from "@/lib/count";
import { SITE } from "@/lib/site";
import { looksTest } from "@/lib/derive";
import type { Signal } from "@/lib/signals";

// POST /api/v1/audit {servers: [{key, version?}]}: the MCP servers already set up on someone's computer (`npx @duom/cli
// audit`), matched to the catalog by package or remote address. Keys are normalized the same way in packages/cli/src/audit.mjs:
// npm:<name>, pypi:<name, _ as ->, oci:<image, no tag or docker.io/>, url:<host/path, no scheme, query or trailing />.
// Only those keys and versions are sent: no paths, keys or environment values.
const KEY = /^(npm|pypi|oci|url):[\w@./:~+-]{1,300}$/;
const PINNED = /^\d+\.\d+\.\d+([-+][\w.-]+)?$/;
const MAX = 50;

// shortcut: no index for this (the catalog database is near its free size limit), so one pass over the MCP rows, ~0.7 s.
// Fine for an occasional audit; add a package-key column with a GIN index if audits become frequent.
const arr = (p: string) => sql.raw(`jsonb_array_elements(case when jsonb_typeof(i.server_json->'${p}') = 'array' then i.server_json->'${p}' else '[]' end)`);
const match = (keys: string[]) => sql`
  select i.name, i.title, i.version, i.signals, i.signal_level, i.popularity, x.k from items i, lateral (
    select 'npm:' || lower(p->>'identifier') k from ${arr("packages")} p where p->>'registryType' = 'npm'
    union all select 'pypi:' || lower(replace(p->>'identifier', '_', '-')) from ${arr("packages")} p where p->>'registryType' = 'pypi'
    union all select 'oci:' || regexp_replace(regexp_replace(lower(regexp_replace(p->>'identifier', '(:[^/:@]*)?(@sha256:.*)?$', '')), '^(index\\.)?docker\\.io/', ''), '^library/', '')
      from ${arr("packages")} p where p->>'registryType' = 'oci'
    union all select 'url:' || lower(regexp_replace(regexp_replace(r->>'url', '^https?://', ''), '[?#].*$|/+$', '')) from ${arr("remotes")} r
  ) x where i.type = 'mcp' and i.hidden_at is null and i.status = 'active' and x.k in (${sql.join(keys.map((k) => sql`${k}`), sql`, `)})`;

type Row = { name: string; title: string; version: string; signals: Signal[]; signal_level: string | null; popularity: number; k: string };

export async function POST(req: Request) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.servers)) return badRequest("Send {servers: [{key, version?}]}");
  const asked = (body.servers as { key?: unknown; version?: unknown }[])
    .slice(0, MAX)
    .map((x) => ({ key: String(x?.key ?? ""), version: typeof x?.version === "string" && PINNED.test(x.version) ? x.version : undefined }));
  const keys = [...new Set(asked.map((x) => x.key).filter((k) => KEY.test(k)))];

  const db = await getDb();
  // Answers match questions by position, so a key DuoM can't read gets an empty answer instead of being left out.
  const rows = keys.length ? ((await db.execute(match(keys))) as unknown as { rows: Row[] }).rows : [];
  // A package listed by several registry entries: the most popular one stands for it.
  const best = new Map<string, Row>();
  // A test entry pointing at the same package or address ("Enrich Probe (test entry)" on example.com) never stands for it.
  for (const r of rows) if (looksTest(r.name, r.title)) continue; else if (!best.has(r.k) || r.popularity > best.get(r.k)!.popularity) best.set(r.k, r);

  // The exact version someone runs can differ from the one DuoM checked, so pinned npm and PyPI versions go to OSV as well.
  const pinned = asked.flatMap((x, i) => (x.version && KEY.test(x.key) && /^(npm|pypi):/.test(x.key) ? [{ i, q: { package: { name: x.key.slice(x.key.indexOf(":") + 1), ecosystem: x.key.startsWith("npm:") ? ("npm" as const) : ("PyPI" as const) }, version: x.version } }] : []));
  const vulns = await osvBatch(pinned.map((p) => p.q)).catch(() => pinned.map(() => null));
  const vulnOf = new Map(pinned.map((p, j) => [p.i, vulns[j]]));

  if (asked.length) count(`check:${CHECK_FROM.find((f) => f === body.from) ?? "cli"}`);
  return ok({
    results: asked.map((x, i) => {
      const r = best.get(x.key);
      return {
        key: x.key,
        version: x.version ?? null,
        vulns: vulnOf.get(i) ?? null, // null: not asked (no pinned version) or OSV did not answer
        item: r
          ? { name: r.name, title: r.title, version: r.version, level: r.signal_level, url: `${SITE}${itemPath(r.name, "mcp")}`, signals: r.signals.map(({ ruleId, severity, message, evidence }) => ({ ruleId, severity, message, evidence })) }
          : null,
      };
    }),
  });
}
