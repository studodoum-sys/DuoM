// The production site. The vercel.app address, not duom.cloud: if the domain ever lapsed, whoever bought it would be
// answering every installed CLI (supply-chain risk), while the vercel.app name stays ours.
// Never localhost: a published CLI pointing there would talk to whatever happens to run on the user's port 3000.
export const DEFAULT_API = "https://duo-m.vercel.app"; // the Vercel project moved accounts on 2026-12-09; the old duom-brown address is gone
const base = process.env.DUOM_API_URL || DEFAULT_API;
export const API = base.replace(/\/$/, "");

// send: sent as JSON with POST; otherwise a GET.
export async function api(path, send) {
  if (!API) throw new Error("No DuoM site set. For a self-hosted or local DuoM, set DUOM_API_URL (for example http://localhost:3000).");
  // DUOM_TEST: DuoM's own test runs say so, or they would look like visitors in its daily numbers (api/v1/audit).
  const headers = { ...(process.env.DUOM_API_KEY && { authorization: `Bearer ${process.env.DUOM_API_KEY}` }), ...(process.env.DUOM_TEST && { "x-duom-test": "1" }) };
  const res = await fetch(API + path, send ? { method: "POST", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(send) } : { headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error === "not_found" ? "Not found in DuoM. Check the name on the item's page." : (body.message ?? `DuoM API error ${res.status}: ${body.error ?? "unknown"}`));
  return body;
}

export const installInfo = (name, client = "") =>
  api(`/api/v1/install/${name.split("/").map(encodeURIComponent).join("/")}${client ? `?client=${encodeURIComponent(client)}` : ""}`);

// What will change on disk for one install option; shared by the CLI and the local MCP server.
export function plan(info, optionIndex = 0) {
  const o = info.options[optionIndex];
  if (!info.options.length) throw new Error(`${info.title} has no install option for this tool. Its page on DuoM shows the ones it has.`);
  if (!o) throw new Error(`No install option ${optionIndex}. Options: ${info.options.map((x, i) => `${i}=${x.option}`).join(", ")}`);
  // The same name the site's snippets use (configKey in apps/web/lib/install-config.ts): "com.notion/mcp" is notion, not mcp.
  const [space = "", last = space] = info.name.split("/");
  const maker = /^(mcp|server|mcp[-_]?server|remote)$/i.test(last) ? space.split(".").filter((x) => !/^(mcp|api|www)$/i.test(x)).pop() : undefined;
  const name = (maker || last).replace(/[^\w-]/g, "-");
  const high = info.signals.filter((s) => s.severity === "high");
  const blanks = o.launch.type === "stdio" ? o.launch.env : o.launch.headers;
  return { o, name, high, blanks };
}

// file: where the config is on this computer. This file is copied for the daily check, so it imports nothing.
export function describe(info, p, file) {
  const lines = [
    `${info.title} (${info.name}) v${info.version}`,
    `Install option: ${p.o.option}`,
    `Will run on your machine: ${p.o.runs}`,
    `Config file: ${file}`,
    info.signals.length ? "Risk signals:" : "Risk signals: none found (registry metadata, known vulnerabilities, and the package code when DuoM could read it; not a safety guarantee)",
    ...info.signals.map((s) => `  [${s.severity}] ${s.message} (${s.evidence})`),
  ];
  // The registry rarely says whether a key is required (Context7 runs without one), so do not claim it is.
  if (p.blanks.length) lines.push(`Key slots left empty: ${p.blanks.join(", ")} (fill in if the server asks)`);
  return lines.join("\n");
}
