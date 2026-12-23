import { z } from "zod";

// A request's body as text, read up to a cap. null: over it. Six 32 MB requests at once took the 1 GB server from 144 to
// 910 MB (2026-12-23), and Request.json() has no limit of its own.
export async function cappedBody(req: Request, max = 256 * 1024): Promise<string | null> {
  if (Number(req.headers.get("content-length") ?? 0) > max) return null;
  const reader = req.body?.getReader();
  if (!reader) return "";
  const dec = new TextDecoder();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + dec.decode();
    size += value.length;
    if (size > max) {
      reader.cancel().catch(() => {});
      return null;
    }
    text += dec.decode(value, { stream: true });
  }
}

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

// How many calls a JSON-RPC body holds: 0 for a single call or text that is not JSON (the MCP SDK answers that itself).
export function jsonArrayLength(text: string): number {
  const v = parse(text);
  return Array.isArray(v) ? v.length : 0;
}

// What POST /api/v1/audit takes. An entry that is not {key, version} stays in its place, with an empty answer. "from" is
// optional: installed CLIs do not send it.
const Audit = z.object({ servers: z.array(z.record(z.string(), z.unknown()).catch({})), from: z.unknown().optional() });
export const auditBody = (text: string): z.infer<typeof Audit> | null => Audit.safeParse(parse(text)).data ?? null;
