// Fields DUOM adds on top of a registry server.json. Pure functions: computed at sync time and stored.
import type { ServerJson } from "./install-config.ts";
import { classifyServer } from "./categories.ts";
import { scanMetadata, type Signal } from "./signals.ts";
import { vendorOf } from "./vendors.ts";

const GENERIC = /^(mcp|server|mcp[-_ ]?server|server[-_ ]?mcp|api|app|main|default|remote)$/i;

// Words a slug spells in lower case that read wrong title-cased ("Aks Gpu Inference", "Codeql", "Aspnet Core").
const WORDS: Record<string, string> = Object.fromEntries(
  [
    ..."MCP API SDK CLI AI LLM RAG GPU CPU AKS AWS GCP PDF XLSX DOCX PPTX CSV JSON YAML SQL HTML CSS UI UX URL HTTP CI SEO HF TTS OCR SSH DNS GH".split(" "),
    "CodeQL", "ASP.NET", "GitHub", "GitLab", "Next.js", "OpenAI", "MongoDB", "GraphQL", "TypeScript", "JavaScript", "iOS", "macOS", "DevOps", "OAuth",
    "WordPress", "PostgreSQL", "BigQuery", "DuckDB", "FastAPI", "PyTorch", "LangChain", "LaTeX", "SwiftUI", "Node.js", "Vue.js", "WebGL",
  ].map((w) => [w.toLowerCase().replace(/[.]/g, ""), w]),
);
Object.assign(WORDS, { aspnet: "ASP.NET", dotnet: ".NET", nextjs: "Next.js", nodejs: "Node.js", vscode: "VS Code", appinsights: "App Insights", applicationinsights: "Application Insights", postgres: "Postgres" });

export const humanize = (s: string) =>
  s
    .replace(/[-_.]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((w) => WORDS[w.toLowerCase()] ?? w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

// io.github.FunplayAI → FunplayAI, cloud.krova → krova. The registry verified this namespace (GitHub login or DNS).
const nsLogin = (ns: string) => ns.match(/^io\.github\.(.+)$/i)?.[1];
const nsLabel = (ns: string) => nsLogin(ns) ?? ns.split(".")[1] ?? ns;

export function displayTitle(s: ServerJson) {
  const t = s.title?.trim();
  // A short all-lowercase title ("tiss") reads like a package id, not a name: rebuild it from the repo name.
  const weak = !t || t.length < 4 || GENERIC.test(t) || (t.length <= 4 && t === t.toLowerCase());
  if (!weak) return t.slice(0, 200); // items_list_index can't hold very long text
  const [ns, repo = ""] = s.name.split("/");
  const h = humanize(repo.length >= 3 && !GENERIC.test(repo) ? repo : nsLabel(ns));
  return /\bMCP\b/.test(h) ? h : `${h} MCP`;
}

// Maker comes from the verified namespace, never from repository.url, which publishers can set to anyone's repo.
export function owner(s: ServerJson) {
  const ns = s.name.split("/")[0];
  const login = nsLogin(ns);
  return login
    ? { name: login, avatar: `https://github.com/${login}.png?size=64`, githubLogin: login }
    : { name: ns.split(".").reverse().join("."), avatar: null, githubLogin: null };
}

// "owner/repo" when the repo belongs to the namespace's own GitHub account, else null (stars are only trusted then).
export const ownRepo = (name: string, repoUrl: string | null) => {
  const login = name.match(/^io\.github\.([^/]+)\//i)?.[1];
  const m = repoUrl?.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(\.git)?\/?$/i);
  return login && m && m[1].toLowerCase() === login.toLowerCase() ? `${m[1]}/${m[2]}`.toLowerCase() : null;
};

// A company namespace's repo (com.stripe/mcp → github.com/stripe/…): its stars count only if the GitHub account's own
// website is that domain (checked in the popularity job), so a look-alike domain can't borrow a famous repo.
export const claimedRepo = (name: string, repoUrl: string | null) => {
  if (name.startsWith("io.github.")) return ownRepo(name, repoUrl);
  const m = repoUrl?.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(\.git)?\/?$/i);
  return m ? `${m[1]}/${m[2]}`.toLowerCase() : null;
};

// com.figma.mcp/x → mcp.figma.com
export const namespaceDomain = (name: string) => name.split("/")[0].split(".").reverse().join(".").toLowerCase();

// The account's website (https://www.stripe.com) is the namespace domain or a parent of it.
export const sameSite = (website: string | null | undefined, domain: string) => {
  let host: string;
  try {
    host = new URL(website ?? "").hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return false;
  }
  return host.includes(".") && (domain === host || domain.endsWith(`.${host}`));
};

export const icon = (s: ServerJson & { icons?: { src?: string }[] }) =>
  s.icons?.map((i) => i.src).find((u) => u?.startsWith("https://")) ?? null;

const SECRET_NAME = /key|token|secret|password|auth|credential|service_?account/i;
// "key": needs a credential; "none": runs without one; null: unknown (remote with no declared headers may use OAuth)
export function auth(s: ServerJson): "key" | "none" | null {
  const envs = (s.packages ?? []).flatMap((p) => p.environmentVariables ?? []);
  const headers = (s.remotes ?? []).flatMap((r) => r.headers ?? []);
  if ([...envs, ...headers].some((v) => v.isSecret || SECRET_NAME.test(v.name))) return "key";
  return s.packages?.length ? "none" : null;
}

const TESTY = /\b(test|testing|demo|example|hello[- ]?world|sample|tmp|temp|playground)\b/i;
export const looksTest = (name: string, title?: string | null) => TESTY.test(`${name} ${title ?? ""}`.replace(/[/._-]/g, " "));
// The same words for SQL over name and title (searches skip these unless "show all" is on).
export const TESTY_SQL = "(^|[^a-z0-9])(test|testing|demo|example|hello[- ]?world|sample|tmp|temp|playground)([^a-z0-9]|$)";
// Shown in the default list only with a source repo, a real description and no test-like name.
export const listed = (s: ServerJson) =>
  !!s.repository?.url && (s.description ?? "").trim().length >= 20 && !TESTY.test(`${s.name} ${s.title ?? ""}`.replace(/[/._-]/g, " "));

const RANK = { high: 3, medium: 2, low: 1, info: 0 } as const;
export function signalSummary(signals: Signal[]) {
  const real = signals.filter((x) => x.severity !== "info");
  const top = real.sort((a, b) => RANK[b.severity] - RANK[a.severity])[0];
  return { signalCount: real.length, signalLevel: top?.severity ?? null };
}

export function derive(s: ServerJson) {
  const signals = scanMetadata(s);
  const o = owner(s);
  return {
    title: displayTitle(s),
    ownerName: o.name,
    ownerAvatar: o.avatar,
    auth: auth(s),
    category: classifyServer(s.name, s.title ?? "", s.description ?? ""),
    // A company's own server is listed even without a public repo (most hosted servers have none).
    listed: listed(s) || !!vendorOf(s.name),
    featured: !!vendorOf(s.name),
    signals,
    ...signalSummary(signals),
  };
}
