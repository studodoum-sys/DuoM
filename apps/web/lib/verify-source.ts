import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "./catalog";
import { savedOrigin } from "./origin";
import type { PackageType } from "./package-fetch";
import { npmProof, pypiProof, type Proof } from "./verify";
import { within } from "./within";

const MS = 3000; // the rest of the page does not wait for this
type Answer = { status: number; body: unknown } | null;
const ask = (url: string, accept = "application/json"): Promise<Answer> =>
  within(MS, fetch(url, { headers: { "user-agent": "duom", accept }, signal: AbortSignal.timeout(MS) }).then(async (r) => ({ status: r.status, body: r.ok ? await r.json() : null })).catch(() => null));

const NpmDist = z.object({ dist: z.object({ integrity: z.string(), attestations: z.object({ url: z.string().startsWith("https://registry.npmjs.org/") }).optional() }) });
const PypiFiles = z.object({ urls: z.array(z.object({ filename: z.string(), url: z.string(), digests: z.object({ sha256: z.string() }) })) });

// null: the file has no signature. undefined: no answer. archive: which of a Python release's files DuoM read (lib/reading.ts).
export async function look(type: PackageType, id: string, version: string, archive: string | null): Promise<Proof | null | undefined> {
  const [name, v] = [type === "npm" ? id.replace("/", "%2F") : encodeURIComponent(id), encodeURIComponent(version)];
  if (type === "npm") {
    const dist = NpmDist.safeParse((await ask(`https://registry.npmjs.org/${name}/${v}`))?.body).data?.dist;
    if (!dist) return undefined;
    if (!dist.attestations) return null;
    const signed = await ask(dist.attestations.url);
    return signed?.body ? npmProof(dist.integrity, signed.body) : undefined;
  }
  const file = PypiFiles.safeParse((await ask(`https://pypi.org/pypi/${name}/${v}/json`))?.body).data?.urls.find((f) => archive && f.url.endsWith(archive));
  if (!file) return undefined;
  const signed = await ask(`https://pypi.org/integrity/${name}/${v}/${encodeURIComponent(file.filename)}/provenance`, "application/vnd.pypi.integrity.v1+json");
  if (signed?.status === 404) return null;
  return signed?.body ? pypiProof(file.digests.sha256, signed.body) : undefined;
}

export async function sourceProof(type: PackageType, id: string, version: string, archive: string | null) {
  "use cache";
  cacheTag(CATALOG_TAG); // the nightly comparison may have reached it
  const [proof, origin] = await Promise.all([look(type, id, version, archive), savedOrigin(type, id, version).catch(() => undefined)]);
  if (proof === undefined || origin === undefined) cacheLife("minutes"); // no answer: ask again soon
  else cacheLife("days"); // a released file does not change
  return { proof, origin };
}
