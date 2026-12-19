// The /check page: reads a pasted MCP config in the browser and asks DuoM about the servers in it. The text itself never
// leaves the browser; lookup() sends package names, pinned versions and server addresses only, as `duom audit` does.
import { z } from "zod";
import { auditQueries, identify, lookup, serversIn, signalsFor, stripJsonc } from "../../../packages/cli/src/mcp-config.mjs";
import type { Signal } from "./signals.ts";

const text = z.string().optional();
const Server = z.looseObject({ command: text, args: z.array(z.union([z.string(), z.number(), z.boolean()])).optional(), url: text, serverUrl: text, httpUrl: text, env: z.record(z.string(), z.unknown()).nullish(), headers: z.record(z.string(), z.unknown()).nullish() });
const Servers = z.array(z.object({ name: z.string(), server: Server }));
type Pasted = z.infer<typeof Servers>;

const runs = (s: unknown) => !!s && typeof s === "object" && ["command", "url", "serverUrl", "httpUrl"].some((k) => k in s);

// A whole config file of any supported tool, or the piece a README shows: the servers with no wrapper, one entry without
// its outer braces, or a single server. Throws when it can't be read; [] when there are no servers in it.
export function readPasted(pasted: string): Pasted {
  const t = pasted.trim();
  if (/^\s*\[mcp_servers\./m.test(t)) return Servers.parse(serversIn({ format: "toml" }, t));
  let doc: unknown;
  try {
    doc = JSON.parse(stripJsonc(t));
  } catch {
    doc = JSON.parse(stripJsonc(`{${t}}`));
  }
  const top = z.record(z.string(), z.unknown()).parse(doc);
  const key = "servers" in top && !("mcpServers" in top) ? "servers" : "mcpServers";
  const wrapped = key in top || "projects" in top ? top : { mcpServers: runs(top) ? { server: top } : Object.fromEntries(Object.entries(top).filter(([, s]) => runs(s))) };
  return Servers.parse(serversIn({ format: "claude", key }, JSON.stringify(wrapped)));
}

const Answer = z.object({
  results: z.array(
    z.object({
      version: z.string().nullable(),
      vulns: z.array(z.string()).nullable(),
      vulnLevel: z.enum(["low", "medium", "high"]).nullish(),
      item: z.object({ title: z.string(), version: z.string().nullable(), url: z.string(), signals: z.array(z.object({ ruleId: z.string(), severity: z.enum(["info", "low", "medium", "high"]), message: z.string(), evidence: z.string() })) }).nullable(),
    }),
  ),
});

// "unlisted": DuoM answered that it doesn't know it. "failed": DuoM did not answer. "local": nothing to look up.
export type Checked = { name: string; runs: string; title?: string; href?: string; state: "listed" | "unlisted" | "failed" | "local"; signals: Pick<Signal, "severity" | "message" | "evidence">[]; basis?: { version: string; pinned: boolean }; watch?: string };

const identified = (servers: Pasted) => servers.map((s) => ({ ...s, scope: "user", id: identify(s.server) }));

// The request body checkServers sends, as text: the page shows it before anything is sent. Batches of 50 are one list here.
export const outgoing = (servers: Pasted, from: "web" | "example"): string => JSON.stringify({ servers: auditQueries(identified(servers)).map((x: { q: unknown }) => x.q), from }, null, 2);

export async function checkServers(servers: Pasted, from: "web" | "example", ask: typeof fetch = fetch): Promise<Checked[]> {
  const found = identified(servers);
  const { results } = await lookup(async (path: string, body: object) => {
    const r = await ask(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, from }) });
    if (!r.ok) throw new Error(String(r.status));
    return Answer.parse(await r.json());
  }, found);
  return found.map((f, i) => {
    const r = results[i];
    return {
      name: f.name,
      runs: f.id.runs,
      title: r?.item?.title,
      href: r?.item ? new URL(r.item.url).pathname : undefined,
      state: !f.id.key ? "local" : !r ? "failed" : r.item ? "listed" : "unlisted",
      signals: signalsFor(f, r),
      // Which version the answer is about: the one pinned in the config, or else DuoM's newest (a package only; a remote server has no version to pin).
      // The catalog name, when it can be watched (a listed package; app/watch-actions.ts checks again).
      watch: r?.item && /^(npm|pypi):/.test(f.id.key ?? "") ? decodeURIComponent(new URL(r.item.url).pathname.replace(/^\/(?:[a-z]{2}\/)?servers\//, "")) : undefined,
      basis: !/^(npm|pypi):/.test(f.id.key ?? "") ? undefined : r?.version ? { version: r.version, pinned: true } : r?.item?.version ? { version: r.item.version, pinned: false } : undefined,
    };
  });
}
