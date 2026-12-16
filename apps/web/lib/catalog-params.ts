// Catalog filters shared by server and client code (no DB imports here).
import { CATEGORIES } from "./categories";

// What users pick is how the server runs, so filters and badges speak in runners; the package source shows on the detail page.
export const RUNS = [
  { id: "npx", raw: "npm", label: "npx" },
  { id: "uvx", raw: "pypi", label: "uvx" },
  { id: "docker", raw: "oci", label: "Docker" },
  { id: "remote", raw: "remote", label: "Remote" },
] as const;
const OTHER_RUN: Record<string, string> = { mcpb: "MCPB", nuget: "dnx", cargo: "cargo" };
export const runLabel = (raw: string) => RUNS.find((r) => r.raw === raw)?.label ?? OTHER_RUN[raw] ?? raw;

export const SORTS = [
  { id: "popular", label: "Popular" },
  { id: "updated", label: "Updated" },
  { id: "new", label: "New" },
] as const;

// Top tabs. A search looks through every type ("all") unless a tab is picked after typing.
export const TYPES = [
  { id: "mcp", label: "MCP", noun: "servers" },
  { id: "skill", label: "Skills", noun: "skills" },
  { id: "stack", label: "Stacks", noun: "stacks" },
  { id: "rule", label: "Rules", noun: "rules" },
] as const;
export const TYPE_BADGE: Record<string, string> = { mcp: "MCP", skill: "Skill", stack: "Stack", rule: "Rule" };
const defaultType = (q: string) => (q ? "all" : "mcp");

// Detail page of an item. Non-MCP names start with their type (skill/..., stack/..., rule/...), so they map to /<name>.
export const itemHref = (name: string, type: string) => (type === "mcp" ? `/servers/${name}` : `/${name}`);

export type ListParams = { q: string; type: string; run: string; cat: string; sort: string; all: boolean; by?: string };

export const listHref = (p: ListParams) => {
  const u = new URLSearchParams();
  if (p.q) u.set("q", p.q);
  if (p.type !== defaultType(p.q)) u.set("type", p.type);
  if (p.type === "mcp" && p.run) u.set("run", p.run);
  if (p.type === "skill" && p.by) u.set("by", p.by);
  if (p.cat) u.set("cat", p.cat);
  if (p.sort !== "popular") u.set("sort", p.sort);
  if (p.type === "mcp" && p.all) u.set("all", "1");
  return `/?${u.size ? u : "type=mcp"}`;
};

// "/" with nothing about the catalog in its address is the home page (tracking tags such as utm_source don't count).
const CATALOG_KEYS = ["q", "type", "run", "cat", "by", "sort", "all", "client"];
export const isLanding = (keys: Iterable<string>) => ![...keys].some((k) => CATALOG_KEYS.includes(k));

// Also the server action's input check: everything here may come from the client.
export function parseParams(sp: Record<string, string | string[] | undefined | boolean>): ListParams {
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const q = str(sp.q).trim().slice(0, 100);
  const type = sp.type === "all" || TYPES.some((t) => t.id === sp.type) ? str(sp.type) : defaultType(q);
  return {
    q,
    type,
    // Runner and quality filters only mean something for MCP servers.
    run: type === "mcp" && RUNS.some((r) => r.id === sp.run) ? str(sp.run) : "",
    cat: CATEGORIES.some((c) => c.id === sp.cat) || sp.cat === "other" ? str(sp.cat) : "",
    sort: SORTS.some((s) => s.id === sp.sort) ? str(sp.sort) : "popular",
    all: type === "mcp" && (sp.all === "1" || sp.all === true),
    by: type === "skill" && /^[\w.-]{1,60}$/.test(str(sp.by)) ? str(sp.by) : "",
  };
}
