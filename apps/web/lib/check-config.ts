// The /check page: reads a pasted MCP config in the browser and asks DuoM about the servers in it. The text itself never
// leaves the browser; lookup() sends package names, pinned versions and server addresses only, as `duom audit` does.
import { z } from "zod";
export { base, identify, sinceMaker } from "../../../packages/cli/src/mcp-config.mjs";
import { auditQueries, base, coverage, fromCommand, identify, lookup, rewritten, serversIn, signalsFor, specOf, stripJsonc, withVersion } from "../../../packages/cli/src/mcp-config.mjs";
import { isMalware, reported, type Shown } from "./malware.ts";
import type { Gains } from "./changes.ts";
import { mainIds, type Pin } from "./pin-choice.ts";

const text = z.string().optional();
const Server = z.looseObject({ command: text, args: z.array(z.union([z.string(), z.number(), z.boolean()])).optional(), url: text, serverUrl: text, httpUrl: text, env: z.record(z.string(), z.unknown()).nullish(), headers: z.record(z.string(), z.unknown()).nullish() });
const Servers = z.array(z.object({ name: z.string(), server: Server }));
type Pasted = z.infer<typeof Servers>;

const runs = (s: unknown) => !!s && typeof s === "object" && ["command", "url", "serverUrl", "httpUrl"].some((k) => k in s);

// A whole config file of any supported tool, or the piece a README shows: the servers with no wrapper, one entry without
// its outer braces, or a single server. An install command ("claude mcp add ...", "npx ...") or a server's address is read as
// the server it would add. Throws when it can't be read; [] when there are no servers in it.
export function readPasted(pasted: string): Pasted {
  const t = pasted.trim();
  if (/^\s*\[mcp_servers\./m.test(t)) return Servers.parse(serversIn({ format: "toml" }, t));
  let doc: unknown;
  try {
    doc = JSON.parse(stripJsonc(t));
  } catch {
    try {
      doc = JSON.parse(stripJsonc(`{${t}}`));
    } catch (e) {
      const servers = Servers.parse(fromCommand(t));
      if (!servers.length) throw e;
      return servers;
    }
  }
  const top = z.record(z.string(), z.unknown()).parse(doc);
  const key = "servers" in top && !("mcpServers" in top) ? "servers" : "mcpServers";
  const wrapped = key in top || "projects" in top ? top : { mcpServers: runs(top) ? { server: top } : Object.fromEntries(Object.entries(top).filter(([, s]) => runs(s))) };
  return Servers.parse(serversIn({ format: "claude", key }, JSON.stringify(wrapped)));
}

// Text that holds servers, so a search field can tell it from a name.
export function readable(pasted: string): boolean {
  try {
    return readPasted(pasted).length > 0;
  } catch {
    return false;
  }
}

const Level = z.enum(["low", "medium", "high"]).nullish();
const Since = z.record(z.string(), z.string());
const Answer = z.object({
  results: z.array(
    z.object({
      key: z.string().optional(),
      version: z.string().nullable(),
      vulns: z.array(z.string()).nullable(),
      vulnLevel: Level,
      recent: z.string().nullish(),
      gone: z.enum(["package", "version"]).nullish(),
      makerOnly: z.array(z.string()).nullish(),
      makerSince: Since.nullish(),
      release: z.object({ version: z.string(), withdrawn: z.boolean(), vulns: z.array(z.string()).nullable(), vulnLevel: Level }).nullish(),
      item: z.object({ title: z.string(), version: z.string().nullable(), url: z.url(), needs: z.array(z.string()).optional(), address: z.string().nullish(), signals: z.array(z.object({ ruleId: z.string(), severity: z.enum(["info", "low", "medium", "high"]), message: z.string(), evidence: z.string() })) }).nullable(),
    }).nullable().catch(null), // Retain valid neighbours when one answer cannot be read.
  ),
});

// What a version could be written into: the package as the config names it. now: the exact version there, which has a known
// problem (one without is left alone). why, ids: that problem; "risk": the server itself has a high signal, so no version is recommended.
export type Unpinned = { key: string; spec: string; now?: string; why?: "malware" | "vuln" | "risk"; ids?: string[] };

// "unlisted": DuoM answered that it doesn't know it. "failed": DuoM did not answer. "local": nothing to look up.
// answer: what lib/connect.ts needs of DuoM's answer to say why it does not start.
// checked: how much of it was, by the rule `duom audit` uses (coverage). missed: a version that could not be checked.
export type Checked = { name: string; runs: string; title?: string; href?: string; state: "listed" | "unlisted" | "failed" | "local"; checked: "full" | "part" | "none"; missed?: string; signals: Shown[]; basis?: { version: string; pinned: boolean }; watch?: string; pin?: Unpinned; answer: { gone?: "package" | "version" | null; needs?: string[]; address?: string | null } | null };

const identified = (servers: Pasted) => servers.map((s) => ({ ...s, scope: "pasted", id: identify(s.server) }));

// The request body checkServers sends, as text: the page shows it before anything is sent. Batches of 50 are one list here.
export const outgoing = (servers: Pasted, from: "web" | "example"): string => JSON.stringify({ servers: auditQueries(identified(servers)).map((x: { q: unknown }) => x.q), from }, null, 2);

// mcp-remote runs here too, whichever server it connects to, so its version is the one to write.
const runsHere = (id: ReturnType<typeof identify>): { key?: string; version?: string } => ("via" in id && id.via ? id.via : id);
type Answered = z.infer<typeof Answer>["results"][number];
type Found = ReturnType<typeof identified>[number] & { viaAnswer?: Answered };
// The version DuoM asked OSV about without getting an answer (not one its nightly check covers). Asking again can help.
function silent(id: { key?: string }, r?: Answered): string | undefined {
  if (!r || r.vulns || r.release?.vulns || !id.key || !/^(npm|pypi):/.test(id.key) || (r.item && [null, r.item.version].includes(r.version))) return;
  const version = r.version ?? r.release?.version;
  return version && `${id.key.replace(/^\w+:/, "")}@${version}`;
}
// The same for the server and for the mcp-remote version it is reached through.
const silentIn = (f: Found, r?: Answered) => silent(f.id, r) ?? ("via" in f.id && f.id.via?.version ? silent(f.id.via, f.viaAnswer) : undefined);
const VERSION_RULES = new Set(["code.known-vuln", "local.vuln", "local.remote-vuln"]);
function unpinned(f: Found, r: { vulns: string[] | null; gone?: string | null } | null, known: (Shown & { ruleId: string })[]): Unpinned | undefined {
  const id = runsHere(f.id);
  const answer = id === f.id ? r : f.viaAnswer;
  const spec = id.key && specOf(f.server, id.key);
  if (answer?.gone === "package") return;
  if (id.key && spec && answer?.gone && !answer.vulns?.length) return { key: id.key, spec }; // no such version: any that exists is better
  if (!id.key || !spec || !answer || (id.version && !answer.vulns?.length)) return;
  const risk = known.some((s) => s.severity === "high" && !VERSION_RULES.has(s.ruleId));
  return { key: id.key, spec, now: id.version, why: risk ? "risk" : !id.version ? undefined : isMalware(known) ? "malware" : "vuln", ...(id.version && !risk && { ids: mainIds(answer.vulns ?? []) }) };
}

export async function checkServers(servers: Pasted, from: "web" | "example", ask: typeof fetch = fetch): Promise<Checked[]> {
  return (await createCheck(servers, from, ask)()).checked;
}

// A retry belongs to this exact input, even if the editor has changed since.
export function createCheck(servers: Pasted, from: "web" | "example", ask: typeof fetch = fetch) {
  const found: Found[] = identified(servers);
  const answers = new Map<object, Answered>();
  const request = async (path: string, body: object) => {
    const r = await ask(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, from }) });
    if (!r.ok) throw new Error(String(r.status));
    return Answer.parse(await r.json());
  };
  return async () => {
    const kept = new Map([...answers].filter(([id, r]) => !silent(id, r)));
    const { offline } = await lookup(request, found, kept);
    kept.forEach((r, id) => answers.set(id, r)); // one asked again without an answer keeps what DuoM said before
    for (const f of found) if ("via" in f.id && f.id.via) f.viaAnswer = answers.get(f.id.via);
    return { checked: found.map((f) => describe(f, answers.get(f.id) ?? null)), retryable: !!offline || found.some((f) => silentIn(f, answers.get(f.id))) };
  };
}

function describe(f: Found, r: Answered): Checked {
  const known = signalsFor(f, r);
  const { level, version, missed: unasked = silentIn(f, r) } = coverage(f, r);
  const unreal = r?.gone === "version" && !r.vulns?.length && "version" in f.id && f.id.version ? `${f.id.key?.replace(/^\w+:/, "")}@${f.id.version}` : undefined; // a version that does not exist was not checked; one taken down for a reason has that reason
  const missed = unreal ?? unasked;
  // A version written there that OSV answered about needs no guess from the list of past reports.
  const past = "version" in f.id && f.id.version && r?.vulns ? [] : reported({ key: f.id.key, command: base(f.server.command) });
  const about = missed ? undefined : (version ?? (r?.vulns ? r.version : r?.item?.version));
  const signals = [...known.filter((s) => s.severity === "high"), ...past, ...known.filter((s) => s.severity !== "high")];
  return {
    name: f.name,
    runs: f.id.runs,
    title: r?.item?.title,
    href: r?.item ? new URL(r.item.url).pathname : undefined,
    state: !f.id.key ? "local" : !r ? "failed" : r.item ? "listed" : "unlisted",
    checked: unreal ? (r?.item ? "part" : "none") : level,
    missed,
    signals,
    pin: f.id.key && !r ? undefined : unpinned(f, r, known),
    answer: r && { gone: r.gone, needs: r.item?.needs, address: r.item?.address },
    // Which version the answer is about: the one pinned in the config, or else DuoM's newest (a package only; a remote server has no version to pin).
    // The catalog name and the pinned version, when it can be watched (parsePick in lib/watch.ts; app/watch-actions.ts checks again).
    watch: r?.item && /^(npm|pypi):/.test(f.id.key ?? "") ? `${decodeURIComponent(new URL(r.item.url).pathname.replace(/^\/(?:[a-z]{2}\/)?servers\//, ""))}@${r.version ? `${f.id.key}@${r.version}` : ""}` : undefined,
    basis: /^(npm|pypi):/.test(f.id.key ?? "") && about ? { version: about, pinned: "version" in f.id && about === f.id.version } : undefined,
  };
}

const PinWhy = z.enum(["newest", "wait", "fix", "older"]);
const Pins = z.object({ results: z.array(z.union([z.object({ state: z.literal("ok"), pin: z.object({ version: z.string(), at: z.number(), newest: z.string(), newestAt: z.number(), why: PinWhy, ids: z.array(z.string()).optional(), makerOnly: z.array(z.string()).optional(), makerSince: Since.optional(), waits: z.number().optional() }), gains: z.object({ hosts: z.array(z.string()), runs: z.array(z.string()) }).nullish() }), z.object({ state: z.enum(["none", "failed"]) })])) });

// row: the server's name in the config. pin: the version to write, or why there is none.
// gains: what the change brings, when DuoM has read the code of both versions.
export type PinRow = { name: string; from: Unpinned; to?: string; pin: Pin | "risk" | "none" | "failed"; gains?: Gains | null };

// The versions to pin the checked servers to, those without one last. Asks with keys and versions that checkServers has already sent.
export async function pinRows(checked: Pick<Checked, "name" | "pin">[], ask: typeof fetch = fetch): Promise<PinRow[]> {
  const rows = checked.flatMap((c) => (c.pin ? [{ name: c.name, from: c.pin }] : []));
  const of = ({ key, now }: Unpinned) => `${key} ${now ?? ""}`;
  const keys = [...new Map(rows.flatMap((r) => (r.from.why === "risk" ? [] : [[of(r.from), r.from] as const]))).values()];
  const got = new Map<string, z.infer<typeof Pins>["results"][number]>();
  for (let i = 0; i < keys.length; i += 50) {
    const part = keys.slice(i, i + 50);
    const r = await ask("/api/v1/pins", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ servers: part.map(({ key, now }) => ({ key, version: now })) }) }).catch(() => null);
    const p = Pins.safeParse(r?.ok ? await r.json().catch(() => null) : null);
    if (p.success) part.forEach((x, j) => got.set(of(x), p.data.results[j]));
  }
  const out = rows.map((r): PinRow => {
    if (r.from.why === "risk") return { ...r, pin: "risk" };
    const a = got.get(of(r.from));
    if (a?.state !== "ok") return { ...r, pin: a?.state ?? "failed" };
    return a.pin.version === r.from.now ? { ...r, pin: "none" } : { ...r, pin: a.pin, gains: a.gains, to: withVersion(r.from.spec, r.from.key, a.pin.version) };
  });
  return [...out.filter((r) => r.to), ...out.filter((r) => !r.to)];
}

// The pasted or opened text with those versions written in. null: it can't be done safely, so the page says what to change by
// hand. ~/.claude.json holds Claude Code's own history and is rewritten while it runs: never handed out whole.
export function withPins(source: string, rows: PinRow[]): string | null {
  const changes = new Map(rows.flatMap((r) => (r.to ? [[r.from.spec, r.to] as const] : [])));
  if (!changes.size || /"projects"\s*:/.test(source)) return null;
  const out: string = rewritten(source, changes);
  try {
    const want = readPasted(source).map((s) => {
      const { key } = runsHere(identify(s.server));
      const spec = key && specOf(s.server, key);
      const to = rows.find((r) => r.from.key === key && r.from.spec === spec)?.to;
      const at = to ? (s.server.args?.findIndex((a) => a === spec) ?? -1) : -1;
      return at < 0 ? s : { ...s, server: { ...s.server, args: s.server.args?.map((a, i) => (i === at ? to : a)) } };
    });
    return JSON.stringify(readPasted(out)) === JSON.stringify(want) ? out : null;
  } catch {
    return null;
  }
}
