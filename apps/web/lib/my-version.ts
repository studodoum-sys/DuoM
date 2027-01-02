// One version of one package, asked the way /check asks: for the version picker on /research/official-mcp-servers.
import { checkServers, pinRows } from "./check-config.ts";
import type { Shown } from "./malware.ts";

// count: published problems in this version (null: there are some, DuoM can't say how many). to: the version to change to.
// watch: what watchServers takes.
export type MyVersion = { count: number | null; severity: Shown["severity"] | null; to: string | null; watch: string | undefined };

// null: it could not be checked now, which is not "no problems".
export async function myVersion(key: string, version: string, ask: typeof fetch = fetch): Promise<MyVersion | null> {
  const [type, id] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
  const server = type === "npm" ? { command: "npx", args: ["-y", `${id}@${version}`] } : { command: "uvx", args: [`${id}@${version}`] };
  const [c] = await checkServers([{ name: id, server }], "example", ask).catch(() => []);
  if (c?.checked !== "full") return null;
  if (!c.pin) return { count: 0, severity: null, to: null, watch: c.watch };
  const [row] = await pinRows([c], ask);
  return { count: c.pin.ids?.length ?? null, severity: c.signals[0]?.severity ?? null, to: row && typeof row.pin === "object" ? row.pin.version : null, watch: c.watch };
}
