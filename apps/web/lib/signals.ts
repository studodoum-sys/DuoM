// Metadata-only risk signals, read from server.json before any code is fetched.
// shortcut: these are the registry-level rules only; code-level rules come with agent-core (Rust/WASM), which replaces this file.
import type { Arg, Pkg, ServerJson } from "./install-config.ts";

export type Severity = "info" | "low" | "medium" | "high";
export type Signal = { ruleId: string; severity: Severity; message: string; evidence: string };

const TOKEN = /\b(sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|xox[abposr]-[\w-]{10,}|AIza[\w-]{30,})/;
const HOST_ACCESS = /^(--privileged|--net(work)?=host|--pid=host|--cap-add(=.*)?)$|docker\.sock|^\/:\/|^-v\s*\/:/;
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/;

const RANGE = /^(latest|\*)$|[\^~*<>]|\.x\b/;
// Docker images may carry the tag or digest in the identifier instead of `version`.
const pinned = (p: Pkg) =>
  (!!p.version && !RANGE.test(p.version)) ||
  (p.registryType === "oci" && (/@sha256:/.test(p.identifier) || /:(?!latest$)[^/:]+$/.test(p.identifier)));

const argText = (a: Arg) => [a.name, a.value, a.default].filter(Boolean) as string[];
const mask = (s: string) => s.replace(TOKEN, (t) => `${t.slice(0, 4)}****`);

export function scanMetadata(s: ServerJson): Signal[] {
  const out: Signal[] = [];
  for (const r of s.remotes ?? []) {
    if (r.url.startsWith("http://") && !LOCAL.test(r.url))
      out.push({ ruleId: "remote.plain-http", severity: "high", message: "Connects over unencrypted HTTP, so keys and data can be exposed", evidence: r.url });
  }
  for (const p of s.packages ?? []) {
    if (["npm", "pypi", "oci"].includes(p.registryType) && !pinned(p))
      out.push({ ruleId: "mcp.unpinned", severity: "medium", message: "Version is not pinned, so each run can install different code", evidence: `${p.identifier}@${p.version ?? "(none)"}` });
    const args = [...(p.runtimeArguments ?? []), ...(p.packageArguments ?? [])].flatMap(argText);
    const host = args.find((a) => HOST_ACCESS.test(a));
    if (p.registryType === "oci" && host)
      out.push({ ruleId: "docker.host-access", severity: "high", message: "The container can reach your whole machine or Docker", evidence: host });
    const values = [...args, ...(p.environmentVariables ?? []).flatMap((e) => [(e as { value?: string }).value, (e as { default?: string }).default])];
    const secret = values.find((v) => v && TOKEN.test(v));
    if (secret) out.push({ ruleId: "secret.plaintext", severity: "high", message: "A secret key may be written into the config", evidence: mask(secret) });
  }
  if (!s.repository?.url)
    out.push({ ruleId: "source.no-repo", severity: "low", message: "No source repository, so the code cannot be checked", evidence: "no repository field" });
  return out;
}
