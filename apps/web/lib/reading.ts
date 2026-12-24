// What the code of one released package can do (lib/abilities.ts) and the signals in it, kept as a file: a version never
// changes, so each is read once (lib/read-package.ts). READER is part of the file's name: when the reading gets better,
// give it a new number. Pages import this file and not the readers, which bring TypeScript's whole parser with them.
import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { z } from "zod";
import { KINDS } from "./abilities-shared.ts";
import { getFile, hasFile, putFile } from "./file-store.ts";
import type { ServerJson } from "./install-config.ts";
import type { PackageType } from "./package-fetch.ts";

const READER = 7;

const found = z.array(z.object({ value: z.string(), at: z.array(z.string()) }));
const Reading = z.object({
  type: z.enum(["npm", "pypi"]),
  id: z.string(),
  version: z.string(),
  files: z.number(),
  unread: z.number(),
  hosts: found, env: found, runs: found, writes: found, deletes: found, reads: found, evals: found, listens: found,
  tools: z.array(z.object({ name: z.string(), description: z.string(), at: z.string(), readOnly: z.boolean().nullable(), can: z.array(z.enum(KINDS)) })),
  signals: z.array(z.object({ ruleId: z.string(), severity: z.enum(["info", "low", "medium", "high"]), message: z.string(), evidence: z.string() })),
  install: z.array(z.string()), // what runs while it is being installed
  onLoad: found, // Python: commands that run as soon as the package is imported
  deps: z.array(z.string()),
  outside: z.array(z.string()), // of those, from a git or web address
  publisher: z.string().nullable(),
  maintainers: z.array(z.string()),
  provenance: z.boolean().nullable(),
  archive: z.string().nullable(),
});
export type Reading = z.infer<typeof Reading>;

const fileOf = (type: PackageType, id: string, version: string, reader = READER) => `code-${createHash("sha256").update(`${reader} ${type}:${id}@${version}`).digest("hex")}.json.gz`;
export const isRead = (type: PackageType, id: string, version: string) => hasFile(fileOf(type, id, version));
export const saveReading = (r: Reading) => putFile(fileOf(r.type, r.id, r.version), gzipSync(JSON.stringify(r)), "application/gzip");

// null: not read yet (or the file store did not answer). orOlder: the last reader's file will do, to show a package while
// the nightly job works through all of them again (about three nights). Never for comparing: it lacks what is new.
export async function savedReading(type: PackageType, id: string, version: string, orOlder = false): Promise<Reading | null> {
  const kept = (reader?: number) => getFile(fileOf(type, id, version, reader)).catch(() => null);
  const file = (await kept()) ?? (orOlder ? await kept(READER - 1) : null);
  return file ? (Reading.safeParse({ onLoad: [], outside: [], ...JSON.parse(gunzipSync(file).toString()) }).data ?? null) : null;
}

export const packagesOf = (j: Pick<ServerJson, "packages"> | null) =>
  (j?.packages ?? []).flatMap((p) => (p.registryType === "npm" || p.registryType === "pypi" ? [{ type: p.registryType as PackageType, id: p.identifier, version: p.version }] : []));
