// MCP servers people add themselves (app/submit-actions.ts). Pure checks plus the lookups that prove a package belongs
// to the repository: the person owns the repository (their GitHub login), and the package points back at it.
import { z } from "zod";
import type { ServerJson } from "./install-config.ts";
import { repoKey } from "./popularity.ts";
import { looksMcp } from "./submit-guard.ts";
import { SUBMIT_KINDS, type SubmitKind } from "./submit-kinds.ts";

export type { SubmitKind };
export const isSubmitKind = (v: unknown): v is SubmitKind => SUBMIT_KINDS.some((k) => k === v);
export const MAX_ITEMS = 20; // per GitHub account
export const DESC_MIN = 20; // the default list's own rule (lib/derive.ts)
export const DESC_MAX = 300;

export function parseRepo(input: string) {
  const m = input.trim().match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-z0-9-]{1,39})\/([\w.-]{1,100}?)(?:\.git)?(?:[/?#].*)?$/i);
  return m && !/^\.+$/.test(m[2]) ? { owner: m[1], repo: m[2] } : null;
}

// Names go into install commands, so only the characters npm and PyPI themselves allow.
const PACKAGE = {
  npm: /^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/i,
  pypi: /^[a-z0-9]([a-z0-9._-]*[a-z0-9])?$/i,
};
export const validPackage = (kind: "npm" | "pypi", id: string) => id.length <= 214 && PACKAGE[kind].test(id);

// A public https address without a login or a query (keys are often put there, and the link is shown to everyone).
export function parseRemote(input: string) {
  if (input.length > 300 || !URL.canParse(input)) return null;
  const u = new URL(input);
  return u.protocol === "https:" && !u.username && !u.password && !u.search && !u.hash && u.hostname.includes(".") ? u : null;
}

// "API_KEY, OTHER_TOKEN" → names; null when one is not a usable variable or header name.
export function parseKeys(input: string) {
  const names = [...new Set(input.split(/[\s,]+/).filter(Boolean))];
  return names.length <= 10 && names.every((n) => /^[a-z_][a-z0-9_-]{0,63}$/i.test(n)) ? names : null;
}

export type Submission = { owner: string; repo: string; title: string; description: string; kind: SubmitKind; id: string; version: string; keys: string[] };

export function toServerJson(s: Submission): ServerJson {
  const vars = s.keys.map((name) => ({ name, isSecret: true, isRequired: true }));
  return {
    name: `io.github.${s.owner}/${s.repo}`,
    title: s.title,
    description: s.description,
    version: s.version,
    repository: { url: `https://github.com/${s.owner}/${s.repo}` },
    ...(s.kind === "remote"
      ? { remotes: [{ type: /\/sse\/?$/.test(s.id) ? "sse" : "streamable-http", url: s.id, headers: vars }] }
      : { packages: [{ registryType: s.kind, identifier: s.id, version: s.version, transport: { type: "stdio" }, environmentVariables: vars }] }),
  };
}

const deps = z.record(z.string(), z.string()).nullish();
const Npm = z.object({ name: z.string().optional(), version: z.string(), description: z.string().nullish(), mcpName: z.string().nullish(), keywords: z.unknown().optional(), dependencies: deps, peerDependencies: deps, devDependencies: deps, repository: z.union([z.string(), z.object({ url: z.string().optional() })]).nullish() });
const Pypi = z.object({ info: z.object({ name: z.string().optional(), version: z.string(), summary: z.string().nullish(), keywords: z.unknown().optional(), requires_dist: z.array(z.string()).nullish(), home_page: z.string().nullish(), project_urls: z.record(z.string(), z.string().nullable()).nullish() }) });

// The package says it is about MCP: in its name, keywords or description, or by using an MCP library (a bundled server
// lists it under devDependencies). Keeps out ordinary libraries picked by mistake.
const aboutMcp = (parts: unknown[]) => /mcp|model.?context.?protocol/i.test(JSON.stringify(parts));

// The repositories a package says it comes from, its newest version, and whether it is an MCP package.
export function packageInfo(kind: "npm" | "pypi", json: unknown) {
  if (kind === "npm") {
    const p = Npm.safeParse(json);
    if (!p.success) return null;
    const { data: d } = p;
    const r = d.repository;
    return {
      version: d.version,
      repos: [repoKey(typeof r === "string" ? r.replace(/^github:/, "https://github.com/") : r?.url)],
      mcp: aboutMcp([d.name, d.description, d.mcpName, d.keywords, ...[d.dependencies, d.peerDependencies, d.devDependencies].map((x) => Object.keys(x ?? {}))]),
    };
  }
  const p = Pypi.safeParse(json);
  if (!p.success) return null;
  const { info: d } = p.data;
  return { version: d.version, repos: [d.home_page, ...Object.values(d.project_urls ?? {})].map((u) => repoKey(u)), mcp: aboutMcp([d.name, d.summary, d.keywords, d.requires_dist]) };
}

// null: no such thing. undefined: the service did not answer, asked twice.
async function getJson(url: string, headers: Record<string, string> = {}, tries = 2): Promise<unknown> {
  const res = await fetch(url, { headers: { "user-agent": "duom", ...headers }, signal: AbortSignal.timeout(8000), cache: "no-store" }).catch(() => null);
  if (res?.status === 404) return null;
  if (res?.ok) return res.json().catch(() => undefined);
  return tries > 1 ? getJson(url, headers, tries - 1) : undefined;
}

export async function lookUpPackage(kind: "npm" | "pypi", id: string) {
  const json = await getJson(kind === "npm" ? `https://registry.npmjs.org/${id.replace("/", "%2F")}/latest` : `https://pypi.org/pypi/${encodeURIComponent(id)}/json`);
  return json ? packageInfo(kind, json) : (json as null | undefined);
}

const Repo = z.object({
  name: z.string(),
  private: z.boolean(),
  description: z.string().nullable(),
  homepage: z.string().nullable(),
  pushed_at: z.string(),
  stargazers_count: z.number(),
  owner: z.object({ login: z.string() }),
});
function github(path: string) {
  const token = process.env.GITHUB_TOKEN;
  return getJson(`https://api.github.com/${path}`, { accept: "application/vnd.github+json", ...(token && { authorization: `Bearer ${token}` }) });
}

export async function lookUpRepo(owner: string, repo: string) {
  const json = await github(`repos/${owner}/${repo}`);
  return json ? repoOf(json, owner) : (json as null | undefined);
}

// GitHub sends the old address of a repository that was given away to its new owner's: without the look at who owns it now,
// the first owner could add it here under the new owner's name.
export function repoOf(json: unknown, owner: string) {
  const p = Repo.safeParse(json);
  return p.success ? (p.data.private || p.data.owner.login.toLowerCase() !== owner.toLowerCase() ? null : p.data) : undefined;
}

// The person's own public repositories, most recently changed first, to pick from.
const RepoRow = z.object({ name: z.string(), description: z.string().nullable(), pushed_at: z.string().nullable(), private: z.boolean(), archived: z.boolean(), topics: z.array(z.string()).optional() });
export async function listRepos(login: string) {
  // shortcut: the newest 100 only; an older one can be pasted as an address.
  const p = z.array(RepoRow).safeParse(await github(`users/${login}/repos?type=owner&sort=pushed&per_page=100`));
  return p.success ? p.data.filter((r) => !r.private && !r.archived).map((r) => ({ name: r.name, description: r.description, pushed: r.pushed_at, mcp: looksMcp(r) })) : null;
}
export type RepoChoice = NonNullable<Awaited<ReturnType<typeof listRepos>>>[number];

export type Found = { kind: "npm" | "pypi"; id: string; version: string };

// package.json and pyproject.toml files worth reading, the ones near the top first. Examples and tests are not what is published.
const SKIP = /(^|\/)(node_modules|examples?|tests?|__tests__|fixtures|templates?|samples?|demos?|docs?|vendor)\//i;
export const manifestPaths = (paths: string[]) =>
  paths
    .filter((p) => /(^|\/)(package\.json|pyproject\.toml)$/.test(p) && !SKIP.test(p))
    .sort((a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b))
    .slice(0, 12);

export function packageName(path: string, text: string): { kind: "npm" | "pypi"; id: string } | null {
  if (path.endsWith("package.json")) {
    try {
      const p = z.object({ name: z.string(), private: z.boolean().optional() }).safeParse(JSON.parse(text));
      return p.success && !p.data.private && validPackage("npm", p.data.name) ? { kind: "npm", id: p.data.name } : null;
    } catch {
      return null; // not JSON
    }
  }
  const id = text.match(/^\[project\][^[]*?^name\s*=\s*["']([^"']+)["']/m)?.[1];
  return id && validPackage("pypi", id) ? { kind: "pypi", id } : null;
}

const Tree = z.object({ tree: z.array(z.object({ path: z.string(), type: z.string() })) });
// The MCP packages this repository publishes: named in its own files, really on npm or PyPI, and pointing back at it.
export async function findPackages(owner: string, repo: string): Promise<Found[]> {
  const tree = Tree.safeParse(await github(`repos/${owner}/${repo}/git/trees/HEAD?recursive=1`));
  if (!tree.success) return [];
  const found = await Promise.all(
    manifestPaths(tree.data.tree.filter((f) => f.type === "blob").map((f) => f.path)).map(async (path) => {
      const text = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${path.split("/").map(encodeURIComponent).join("/")}`, { signal: AbortSignal.timeout(5000), cache: "no-store" })
        .then((r) => (r.ok ? r.text() : ""))
        .catch(() => "");
      const p = packageName(path, text);
      const info = p && (await lookUpPackage(p.kind, p.id));
      return p && info?.mcp && info.repos.includes(`${owner}/${repo}`.toLowerCase()) ? { ...p, version: info.version } : null;
    }),
  );
  return found.filter((p) => p !== null).sort((a, b) => Number(/mcp/i.test(b.id)) - Number(/mcp/i.test(a.id)));
}
