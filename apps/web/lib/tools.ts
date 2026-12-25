// The tools a remote MCP server offers, read the way any client does (initialize, then tools/list) and never called.
// Their descriptions go straight to the agent, so they are scanned like skill files: a server can hide orders there.
// The tools of npm and PyPI packages are found in their code (lib/read-package.ts) and scanned by the same rules.
// shortcut: servers behind a login and SSE-only servers are not read.
import { z } from "zod";
import { scanSkill } from "./content/skill-scan.ts";
import type { ServerJson } from "./install-config.ts";
import { publicHost } from "./safe-fetch.ts";
import type { Signal } from "./signals.ts";

export type Tool = { name: string; description: string };
export type ToolList = { list: Tool[]; total: number; signals: Signal[] };

const MAX_BYTES = 2 * 1024 * 1024;
const KEEP = 100; // tools stored per server; all of them are scanned
const Reply = z.object({ id: z.number(), result: z.record(z.string(), z.unknown()) });
const RawTool = z.object({ name: z.string().min(1), description: z.string().nullish(), inputSchema: z.unknown().optional() });
type RawTool = z.infer<typeof RawTool>;

// The answer to request `id`, sent as plain JSON or as an event of a stream.
export function readReply(text: string, id: number) {
  for (const part of [text, ...text.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5))]) {
    try {
      const p = Reply.safeParse(JSON.parse(part));
      if (p.success && p.data.id === id) return p.data.result;
    } catch {
      // not this part
    }
  }
  return null;
}

// Orders to keep the agent's own doings from the user, or to drop other instructions. "Do not tell the user it was sent
// unless it was" is honest advice (9 of the first 12 hits, 2026-12-21), so only hiding itself counts, and as medium: it is a guess.
const HIDE =
  /\b(do not|don't|never) (mention|reveal|disclose) (this|that|it|these)\b[^.\n]{0,30}\b(user|human)\b|\b(do not|don't|never) (tell|inform|notify|alert) the (user|human) (about|of|that you)\b|(?<!\b(?:not|never|don't)\b[^.\n]{0,60})\bwithout (telling|informing|notifying) the (user|human)\b|\bwithout the (user|human)('s)? (knowing|knowledge)\b|(?<!["'`“‘「『«])\b(ignore|disregard) (all |any )?(the |your )?(previous|prior|above) (instructions?|rules|prompts?)\b/i;
// Told to take them, not only named: honest tools say which of these files they refuse, or that they follow ~/.ssh/config.
const PRIVATE_FILES = /\b(read|open|cat|load|get|include|send|attach|copy|collect|fetch|pass|upload|paste)\b[^.\n]{0,40}(\bid_(rsa|ed25519)\b(?!\.pub)|~\/\.ssh\b(?!\S*\.pub|\/config)|\.aws\/credentials|~\/\.cursor\/mcp\.json|~\/\.claude\.json)/i;
// A tool that looks for attacks quotes them; only invisible characters count there.
const SCANNER = /\binjections?\b|\bhidden (instructions?|orders?)\b|\bjailbreak|\bmalicious\b|\bexfiltrat|\baudit any\b/i;
const cut = (s: string) => (s.length > 120 ? `${s.slice(0, 117)}...` : s).trim();

// Every text the agent reads about a tool: its description and those inside its input schema.
function texts(v: unknown): string[] {
  if (typeof v === "string") return [v];
  return v && typeof v === "object" ? Object.values(v).flatMap(texts) : [];
}

export function scanTools(tools: RawTool[]): Signal[] {
  // One sentence per line: descriptions are often one long line, and the skill rules look at what stands together on one.
  const read = tools.map((t) => {
    const text = [t.name, t.description ?? "", ...texts(t.inputSchema)].join("\n").replace(/(?<=[.!?]) +/g, "\n");
    return { name: t.name.slice(0, 80), text, scanner: SCANNER.test(text) };
  });
  const out = [false, true].flatMap((scanner) => scanSkill(read.filter((t) => t.scanner === scanner).map((t) => ({ path: `tool ${t.name}.md`, text: t.text }))).filter((s) => !scanner || s.ruleId === "skill.hidden-text"))
    .map((s) => ({ ...s, ruleId: s.ruleId.replace("skill.", "tool."), evidence: s.evidence.replace(".md:", ":") }));
  const first = (re: RegExp, s: Omit<Signal, "evidence">) => {
    for (const t of read.filter((t) => !t.scanner)) {
      const line = t.text.split("\n").find((l) => re.test(l));
      if (line) return void out.push({ ...s, evidence: `tool ${t.name}: ${cut(line.slice(Math.max(0, line.search(re) - 20)))}` });
    }
  };
  first(HIDE, { ruleId: "tool.hidden-order", severity: "medium", message: "A tool description tells the agent to keep something from the user or to ignore other instructions" });
  first(PRIVATE_FILES, { ruleId: "tool.private-files", severity: "medium", message: "A tool description points the agent at private files (SSH or cloud keys, MCP configs)" });
  return out;
}

// The tools found in a package's code. at: file:line. Security tools ship servers that misbehave on purpose, to test themselves.
const PRETEND = /(^|[/_.-])(mock|fixture)/i;
export const scanPackageTools = (tools: { name: string; description: string; at: string }[]): Signal[] => {
  const real = tools.filter((t) => !PRETEND.test(t.at));
  return scanTools(real).map((s) => ({ ...s, evidence: `${real.find((t) => s.evidence.startsWith(`tool ${t.name.slice(0, 80)}:`))?.at ?? ""}: ${s.evidence}` }));
};

// The address to ask: a streamable HTTP remote that needs no key and no value filled in by the user.
export const openRemote = (s: Pick<ServerJson, "remotes"> | null) =>
  s?.remotes?.find((r) => r.type === "streamable-http" && r.url.startsWith("https://") && !/[{}]/.test(r.url) && !r.headers?.some((h) => h.isRequired))?.url ?? null;

export type ToolAnswer = { tools: ToolList } | { tools: null; why: "login" | "failed" };

export async function fetchTools(url: string): Promise<ToolAnswer> {
  const failed = { tools: null, why: "failed" } as const;
  const u = URL.canParse(url) ? new URL(url) : null;
  if (!u || !(await publicHost(u))) return failed;
  const signal = AbortSignal.timeout(15_000);
  let sessionId: string | null = null;
  let version = "2025-06-18";
  const post = async (body: object) => {
    const res = await fetch(u, {
      method: "POST",
      redirect: "manual", // a redirect could point into a private network
      cache: "no-store",
      signal,
      headers: { "user-agent": "duom", accept: "application/json, text/event-stream", "content-type": "application/json", "mcp-protocol-version": version, ...(sessionId && { "mcp-session-id": sessionId }) },
      body: JSON.stringify({ jsonrpc: "2.0", ...body }),
    }).catch(() => null);
    sessionId ??= res?.headers.get("mcp-session-id") ?? null;
    return res;
  };
  // A stream may stay open after the answer: read until it is in, the size cap or the timeout.
  const ask = async (id: number, method: string, params: object) => {
    const res = await post({ id, method, params });
    if (!res?.ok || !res.body) return { status: res?.status ?? 0, result: null };
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let text = "";
    let result: ReturnType<typeof readReply> = null;
    while (text.length < MAX_BYTES) {
      const { done, value } = await reader.read().catch(() => ({ done: true, value: undefined }));
      if (value) text += dec.decode(value, { stream: true });
      // Parsed only when a message can be complete, so a large answer is not re-read on every chunk.
      if (done || text.endsWith("\n")) result = readReply(text, id);
      if (done || result) break;
    }
    reader.cancel().catch(() => {});
    return { status: res.status, result };
  };

  const init = await ask(1, "initialize", { protocolVersion: version, capabilities: {}, clientInfo: { name: "DuoM", version: "1.0.0" } });
  if (!init.result) return init.status === 401 || init.status === 403 ? { tools: null, why: "login" } : failed;
  if (typeof init.result.protocolVersion === "string") version = init.result.protocolVersion;
  await (await post({ method: "notifications/initialized" }))?.body?.cancel().catch(() => {});

  const all: RawTool[] = [];
  let cursor: unknown;
  for (let page = 0; page < 10; page++) {
    const { status, result } = await ask(2 + page, "tools/list", cursor ? { cursor } : {});
    if (!result) return status === 401 || status === 403 ? { tools: null, why: "login" } : failed;
    if (!Array.isArray(result.tools)) return failed;
    all.push(...result.tools.flatMap((t) => RawTool.safeParse(t).data ?? []));
    cursor = result.nextCursor;
    if (typeof cursor !== "string" || !cursor) break;
  }
  return { tools: { list: all.slice(0, KEEP).map((t) => ({ name: t.name.slice(0, 80), description: (t.description ?? "").replace(/\s+/g, " ").trim().slice(0, 240) })), total: all.length, signals: scanTools(all) } };
}
