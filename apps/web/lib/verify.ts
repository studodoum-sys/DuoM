// "DuoM verified": six things that are true of one exact version, each of which anybody can check again. It is not a promise
// that a server is safe. Never loosen a step to let more servers through: the word is worth what the steps are.
import { z } from "zod";
import type { items } from "../db/schema.ts";
import type { Reading } from "./reading.ts";

export type Proof = { repo: string; at: number }; // the public source a file was built from, and when it was signed (ms)
export const STEPS = ["code", "vulns", "patterns", "install", "source", "age"] as const;
// ok: null: could not be found out. how: passed in the second way: "matched" by DuoM's own comparison, "crash" with a note.
export type Step = { id: (typeof STEPS)[number]; ok: boolean | null; how?: "matched" | "crash" };
// What lib/source-check.ts found for a package without a signature: how many of its code files are in the public source.
export type Origin = { repo: string; at: number | null; files: number; same: number };

const WAIT = 7 * 86_400_000; // most malicious releases are reported within a few days (lib/pin-choice.ts waits as long)
const VULNS = new Set(["code.known-vuln", "code.dep-vuln", "code.dep-vuln-major"]);
// Advisories read by hand: in a package the server uses, fixed only in a newer major version, and able to use up its memory
// but not to read or change anything. Add one only after reading it; the page says it is there.
const CRASH_ONLY = new Set(["GHSA-mrhx-c7xc-m3w5"]); // zod 3: a huge array in one request
const crashOnly = (s: { ruleId: string; evidence: string }) =>
  s.ruleId === "code.dep-vuln-major" && s.evidence.split("; ").every((d) => { const ids = d.split(": ")[1]?.split(", ") ?? []; return ids.length > 0 && ids.every((id) => CRASH_ONLY.has(id)); });

const Statement = z.object({ subject: z.array(z.object({ digest: z.record(z.string(), z.string()) })) });
const Built = Statement.extend({ predicate: z.object({ buildDefinition: z.object({ externalParameters: z.object({ workflow: z.object({ repository: z.string() }) }) }) }) });
const Signed = z.array(z.object({ integratedTime: z.coerce.number().positive() })).min(1);
const decode = (payload: string): unknown => {
  try {
    return JSON.parse(Buffer.from(payload, "base64").toString());
  } catch {
    return null;
  }
};

const Npm = z.object({ attestations: z.array(z.object({ predicateType: z.string(), bundle: z.unknown() })) });
const NpmBundle = z.object({ dsseEnvelope: z.object({ payload: z.string() }), verificationMaterial: z.object({ tlogEntries: Signed }) });
// shortcut: npm and PyPI check the signature itself when a release is published; here only that it names this very file.
// Check it with sigstore as well if DuoM ever takes files from anywhere else.
export function npmProof(integrity: string, answer: unknown): Proof | null {
  const slsa = Npm.safeParse(answer).data?.attestations.find((a) => a.predicateType.startsWith("https://slsa.dev/provenance/"));
  const bundle = NpmBundle.safeParse(slsa?.bundle).data;
  const said = bundle && Built.safeParse(decode(bundle.dsseEnvelope.payload)).data;
  if (!bundle || !said || !said.subject.some((s) => s.digest.sha512 && `sha512-${Buffer.from(s.digest.sha512, "hex").toString("base64")}` === integrity)) return null;
  return { repo: said.predicate.buildDefinition.externalParameters.workflow.repository, at: bundle.verificationMaterial.tlogEntries[0].integratedTime * 1000 };
}

const Pypi = z.object({
  attestation_bundles: z.array(z.object({
    publisher: z.object({ kind: z.string(), repository: z.string().optional() }),
    attestations: z.array(z.object({ envelope: z.object({ statement: z.string() }), verification_material: z.object({ transparency_entries: Signed }) })),
  })),
});
export function pypiProof(sha256: string, answer: unknown): Proof | null {
  for (const b of Pypi.safeParse(answer).data?.attestation_bundles ?? []) {
    if (b.publisher.kind !== "GitHub" || !b.publisher.repository) continue;
    const a = b.attestations.find((x) => Statement.safeParse(decode(x.envelope.statement)).data?.subject.some((s) => s.digest.sha256 === sha256));
    if (a) return { repo: `https://github.com/${b.publisher.repository}`, at: a.verification_material.transparency_entries[0].integratedTime * 1000 };
  }
  return null;
}

export const repoId = (url: string | null) => url?.toLowerCase().match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?(?:[/?#]|$)/)?.[1];
export const sameRepo = (a: string | null, b: string | null) => !!repoId(a) && repoId(a) === repoId(b);

type Item = Pick<typeof items.$inferSelect, "version" | "codeCheckedVersion" | "codeRead" | "signals" | "deps" | "depsVersion" | "repoUrl">;
type Input = {
  reading: Pick<Reading, "version" | "files" | "unread" | "install" | "onLoad" | "outside" | "signals"> | null;
  item: Item;
  version: string; // the package's own
  proof: Proof | null | undefined; // null: it has none; undefined: no answer
  origin?: Origin | null; // null: not compared yet
  now?: number;
};
export function verify({ reading, item, version, proof, origin, now = Date.now() }: Input): Step[] {
  const r = reading?.version === version && reading.files > 0 ? reading : null;
  const checked = item.codeCheckedVersion === item.version && item.codeRead === true;
  const failed = item.codeCheckedVersion === item.version && item.codeRead === false;
  const risks = [...item.signals, ...(r?.signals ?? [])].filter((s) => s.severity !== "info" && !VULNS.has(s.ruleId));
  const vulns = item.signals.filter((s) => VULNS.has(s.ruleId));
  const noted = vulns.length > 0 && vulns.every(crashOnly);
  const matched = !proof && !!origin && origin.files > 0 && origin.same === origin.files && sameRepo(origin.repo, item.repoUrl);
  const at = proof?.at ?? origin?.at;
  const known = (looked: boolean, found: boolean) => (found ? false : looked || null);
  return [
    { id: "code", ok: failed ? false : checked && r ? r.unread === 0 : null },
    // Any known vulnerability, also one that is only a note on the page, in the package or in what it brings along (but see CRASH_ONLY).
    { id: "vulns", ok: known(checked && !!item.deps && item.depsVersion === item.version, vulns.length > 0 && !noted), ...(noted ? { how: "crash" } : {}) },
    { id: "patterns", ok: known(checked && !!r, risks.length > 0) },
    { id: "install", ok: r && !r.install.length && !r.onLoad.length && !r.outside.length },
    { id: "source", ok: proof ? sameRepo(proof.repo, item.repoUrl) : origin ? matched : null, ...(matched ? { how: "matched" } : {}) },
    { id: "age", ok: at ? now - at >= WAIT : null },
  ];
}
