// Checks on a remote MCP server someone adds: that an MCP server answers there, and that whoever runs it names this
// repository. The proof has to come from the server: anyone can write another server's address in their own repository.
import { z } from "zod";
import { repoKey } from "./popularity.ts";
import { publicHost, safeFetch } from "./safe-fetch.ts";

export const PROOF_PATH = "/.well-known/duom.txt";
const Init = z.object({ result: z.object({ protocolVersion: z.string(), serverInfo: z.object({ websiteUrl: z.string().optional() }).optional() }) });

// The answer to `initialize`, sent as JSON or as the first event of a stream.
export function readInit(text: string) {
  for (const part of [text, ...text.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5))]) {
    try {
      const p = Init.safeParse(JSON.parse(part));
      if (p.success) return p.data.result;
    } catch {
      // not this part
    }
  }
  return null;
}

// A stream may stay open after its first event: read until that event is in, 64 KB or the timeout.
async function firstAnswer(res: Response) {
  const dec = new TextDecoder();
  const reader = res.body?.getReader();
  let text = "";
  while (reader && text.length < 65_536) {
    const { done, value } = await reader.read().catch(() => ({ done: true, value: undefined }));
    if (value) text += dec.decode(value, { stream: true });
    if (done || readInit(text)) break;
  }
  reader?.cancel().catch(() => {});
  return readInit(text);
}

// undefined: nothing answered. `mcp`: an MCP server, or one that asks for a login first. `owned`: it names `repo` ("owner/name").
export async function checkRemote(u: URL, repo: string): Promise<{ mcp: boolean; owned: boolean } | undefined> {
  if (!(await publicHost(u))) return undefined;
  const sse = /\/sse\/?$/.test(u.pathname);
  const res = await fetch(u, {
    method: sse ? "GET" : "POST",
    redirect: "manual", // a redirect could point into a private network
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: { "user-agent": "duom", accept: sse ? "text/event-stream" : "application/json, text/event-stream", ...(!sse && { "content-type": "application/json" }) },
    body: sse ? undefined : JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "DuoM", version: "1.0.0" } } }),
  }).catch(() => null);
  if (!res) return undefined;
  const init = !sse && res.ok ? await firstAnswer(res) : null;
  const stream = sse && res.ok && /event-stream/.test(res.headers.get("content-type") ?? "");
  await res.body?.cancel().catch(() => {});
  if (!init && !stream && res.status !== 401) return { mcp: false, owned: false };
  const key = repo.toLowerCase();
  if (repoKey(init?.serverInfo?.websiteUrl) === key) return { mcp: true, owned: true };
  const file = await safeFetch(new URL(PROOF_PATH, u).href, { maxBytes: 10_000 });
  const lines = file ? new TextDecoder().decode(file.body).split(/\s+/) : [];
  // Only lines that are the address itself: a site's own page, served for every path, may link to anyone's repository.
  return { mcp: true, owned: lines.some((l) => /^https:\/\/github\.com\//i.test(l) && repoKey(l) === key) };
}
