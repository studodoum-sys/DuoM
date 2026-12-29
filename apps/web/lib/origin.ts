// What DuoM found when it compared a package without a signature with its public source (lib/source-check.ts), kept as a
// file: neither changes for a released version. MATCHER is part of the name: when the comparison gets better, raise it.
// Pages import this file and not the comparison, which brings TypeScript's whole compiler with it.
import { createHash } from "node:crypto";
import { z } from "zod";
import { getFile, putFile } from "./file-store.ts";
import type { PackageType } from "./package-fetch.ts";

const MATCHER = 1;

const Found = z.object({
  repo: z.string(),
  at: z.number().nullable(), // when the registry received the version (ms): its own clock, not the maker's
  ref: z.string().nullable(), // the commit or tag compared with; null: none was found for this version
  files: z.number(),
  same: z.number(),
  other: z.array(z.string()),
});
export type Found = z.infer<typeof Found>;

const fileOf = (type: PackageType, id: string, version: string) => `origin-${createHash("sha256").update(`${MATCHER} ${type}:${id}@${version}`).digest("hex")}.json`;
export const saveOrigin = (type: PackageType, id: string, version: string, found: Found) => putFile(fileOf(type, id, version), new TextEncoder().encode(JSON.stringify(found)), "application/json");
// null: not compared yet. Throws when the file store does not answer.
export async function savedOrigin(type: PackageType, id: string, version: string): Promise<Found | null> {
  const file = await getFile(fileOf(type, id, version));
  return file ? (Found.safeParse(JSON.parse(new TextDecoder().decode(file))).data ?? null) : null;
}
