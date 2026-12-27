// Reads packages: one when asked, and every server's in the nightly job. What it finds is kept by lib/reading.ts.
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "../db/client";
import { items } from "../db/schema.ts";
import { abilitiesOf, LIMITS } from "./abilities.ts";
import { mergeCodeSignals, scanPackage, scanPython } from "./code-scan.ts";
import { FIXED_FILE, FixedFile } from "./fixed.ts";
import type { ServerJson } from "./install-config.ts";
import { getFile } from "./file-store.ts";
import { fetchRelease } from "./latest.ts";
import { packageKey } from "./maker-advisories.ts";
import { fetchPackage, type PackageCode, type PackageType } from "./package-fetch.ts";
import { queue } from "./queue.ts";
import { isRead, packagesOf, type Reading, saveReading } from "./reading.ts";
import type { Signal } from "./signals.ts";
import { timeLimit } from "./time-limit.ts";
import { scanPackageTools } from "./tools.ts";

// Throws when the code takes longer than the limits.
export async function readPackage(type: PackageType, id: string, code: PackageCode, limits = LIMITS): Promise<Reading> {
  const a = await abilitiesOf(code.files, limits);
  const same = timeLimit(limits.file, () => (type === "npm" ? scanPackage(code.files, code.scripts) : scanPython(code.files, code.sdist)));
  const inTools = timeLimit(limits.file, () => scanPackageTools(a.tools));
  if (code.outside.length) same.push({ ruleId: "code.outside-dep", severity: "low", message: "Installs a part from a git or web address, not from the registry", evidence: code.outside[0].slice(0, 160) });
  const cap = <T,>(list: T[]) => list.slice(0, 200);
  return {
    type, id, version: code.version, files: a.files, unread: a.unread,
    hosts: cap(a.hosts), env: cap(a.env), runs: cap(a.runs), writes: cap(a.writes), deletes: cap(a.deletes), reads: cap(a.reads), evals: cap(a.evals), listens: cap(a.listens),
    tools: a.tools.slice(0, 400).map((t) => ({ ...t, description: t.description.slice(0, 1500) })),
    // The scanners share some rules: one line each.
    signals: [...new Map([...a.signals, ...same, ...inTools].map((s) => [s.ruleId, s])).values()],
    install: type === "npm" ? ["preinstall", "install", "postinstall"].flatMap((h) => (code.scripts[h] ? [`${h}: ${code.scripts[h]}`.slice(0, 200)] : [])) : code.sdist ? ["setup.py"] : [],
    onLoad: cap(a.onLoad), deps: code.deps, outside: code.outside, publisher: code.publisher, maintainers: code.maintainers, provenance: code.provenance, archive: code.archive,
  };
}

// For the jobs, which fetch several packages at once. Reading a package takes about 35 times its size in memory (50 MB of
// code: 1.7 GB), so large ones side by side ended a night's run (2026-12-27). It is all CPU work: in turn takes no longer.
const inTurn = queue();
export const readInTurn = (type: PackageType, id: string, code: PackageCode): Promise<Reading> => inTurn(() => readPackage(type, id, code));

// Reads the packages of every server, the most popular first, that no run has read yet: the version the registry lists and,
// for the first `newest` servers, the package's newest release too, so the two can be compared. Several runs share the
// work: each takes the servers whose place in the list falls to it.
export async function refreshReadings(db: Db, minutes: number, [mine, runs]: [number, number] = [0, 1], newest = 3000, flag = addSignals) {
  const until = Date.now() + minutes * 60_000;
  // The database picks this run's share, so four runs do not each download the whole list, and opens only that share's
  // entries. Still about a minute: ranking reads every row.
  const all = db.select({ name: items.name, serverJson: items.serverJson, place: sql<number>`(row_number() over (order by ${items.popularity} desc, ${items.name}) - 1)::int`.as("place") }).from(items)
    .where(and(eq(items.type, "mcp"), isNull(items.hiddenAt), sql`${items.kinds} && array['npm', 'pypi']::text[]`)).as("ranked");
  const packages = sql<ServerJson["packages"]>`(select jsonb_agg(jsonb_build_object('registryType', p->'registryType', 'identifier', p->'identifier', 'version', p->'version')) from jsonb_array_elements(${all.serverJson}->'packages') p)`;
  const rows = await db.select({ name: all.name, packages, place: all.place }).from(all).where(sql`${all.place} % ${runs}::int = ${mine}::int`).orderBy(all.place);
  const to = await recommendedNow().catch((): Record<string, string> => ({})); // without them the comparison before an update says less
  const out = { read: 0, had: 0, failed: 0, flagged: 0, servers: rows.length, reached: 0 };
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < rows.length && Date.now() < until) {
      const r = rows[i++];
      out.reached = i;
      for (const p of packagesOf({ packages: r.packages })) {
        const release = r.place < newest || !p.version ? await fetchRelease(p.type, p.id, 5000) : null;
        for (const version of new Set([p.version, release?.version, to[packageKey(p.type, p.id)]])) {
          if (!version) continue;
          if (await isRead(p.type, p.id, version).catch(() => true)) {
            out.had++;
            continue;
          }
          // One odd package, or a hiccup of the file store, must not end the night's run.
          const reading = await fetchPackage(p.type, p.id, version).then(async (code) => {
            const r = code && (await readInTurn(p.type, p.id, code));
            if (r) await saveReading(r);
            return r;
          }).catch((e: unknown) => void console.warn(`${p.type}:${p.id}@${version} could not be read: ${String(e)}`));
          if (!reading) {
            out.failed++;
            continue;
          }
          out.read++;
          if (version === p.version && (await flag(db, r.name, reading.signals))) out.flagged++;
        }
      }
    }
  }));
  return out;
}

// The versions /fixed tells people to change to.
async function recommendedNow() {
  const file = await getFile(FIXED_FILE);
  return file ? FixedFile.parse(JSON.parse(new TextDecoder().decode(file))).to : {};
}

// What the code check (refreshCodeSignals) of the same version did not find. It looks here itself when it runs later.
async function addSignals(db: Db, name: string, signals: Signal[]) {
  if (!signals.length) return false;
  const [r] = await db.select({ version: items.version, checked: items.codeCheckedVersion, old: items.codeSignals }).from(items).where(eq(items.name, name));
  const more = signals.filter((s) => !r?.old?.some((o) => o.ruleId === s.ruleId));
  if (!r || r.checked !== r.version || !more.length) return false;
  await db.update(items).set({ codeSignals: [...(r.old ?? []), ...more] }).where(eq(items.name, name));
  await mergeCodeSignals(db, [name]);
  return true;
}
