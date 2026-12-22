// `duom diff`: what changed in a package's code between two versions, read by DuoM without running it (/api/v1/changes).
import { COLOR, plural } from "./audit.mjs";

// "tavily-mcp@0.2.9", "mcp-server-git==0.6.2" or "pypi:mcp-server-git": the way configs write them. == is Python's.
export function packageOf(word) {
  const m = String(word ?? "").match(/^(?:(npm|pypi):)?(@?[^@=\s]+)(?:(@|==)(\S+))?$/i);
  if (!m) return null;
  return { key: `${m[1]?.toLowerCase() ?? (m[3] === "==" ? "pypi" : "npm")}:${m[2]}`, from: m[4] };
}

const KINDS = { hosts: "Connects to", env: "Reads settings", runs: "Runs programs", writes: "Writes files", deletes: "Deletes files", reads: "Reads files", evals: "Runs text as code", listens: "Opens a port" };
const names = (list, max = 12) => list.slice(0, max).join(", ") + (list.length > max ? ` and ${list.length - max} more` : "");
const shown = (v) => (v === "*" ? "(decided while it runs)" : v === "(package)" ? "its own folder" : v.replaceAll("*", "..."));

export function diffText(r, { color = false } = {}) {
  const paint = (style, s) => (color ? `\x1b[${COLOR[style]}m${s}\x1b[0m` : s);
  // Tool names and addresses come out of someone else's code: a control character in them could redraw the terminal.
  const clean = (s) => String(s).replace(/[\p{Cc}\p{Cf}]/gu, " ");
  const lines = ["", `${paint("bold", clean(r.package.replace(/^\w+:/, "")))} ${clean(r.from)} -> ${paint("bold", clean(r.to))}  ${paint("dim", "read from its code, which was not run")}`];
  const part = (title, rows) => rows.length && lines.push("", paint("bold", title), ...rows.map((x) => `  ${x}`));
  const values = (found) => Object.entries(KINDS).flatMap(([k, label]) => (found[k]?.length ? [`${paint("dim", `${label}:`)} ${clean(names(found[k].map((x) => shown(x.value))))}`] : []));
  const c = r.changes;
  part("Look at these first", r.first.map((x) => `${x.severity ? paint(x.severity === "high" ? "high" : "medium", `[${x.severity}] `) : "- "}${clean(x.text)}${x.evidence ?? x.at ? paint("dim", ` (${clean(x.evidence ?? x.at)})`) : ""}`));
  if (!r.first.length) lines.push("", "No new risk signals, no unknown publisher, and nothing it could not already do.");
  part(`New in ${clean(r.to)}`, values(c.added));
  const reworded = c.tools.changed.filter((t) => t.description).map((t) => t.name);
  part("Tools", [
    ...(c.tools.added.length ? [`${plural(c.tools.added.length, "new tool")}: ${clean(names(c.tools.added.map((t) => t.name)))}`] : []),
    ...(c.tools.removed.length ? [`${plural(c.tools.removed.length, "tool")} removed: ${clean(names(c.tools.removed))}`] : []),
    ...(c.tools.renamed.length ? [`${plural(c.tools.renamed.length, "tool")} renamed: ${clean(names(c.tools.renamed.map((t) => `${t.before} -> ${t.after}`)))}`] : []),
    ...(reworded.length ? [`${plural(reworded.length, "description")} changed: ${clean(names(reworded))}`] : []),
  ]);
  part(`No longer in ${clean(r.to)}`, values(c.removed));
  part("Packages it needs", [...(c.deps.added.length ? [`added: ${clean(names(c.deps.added))}`] : []), ...(c.deps.removed.length ? [`removed: ${clean(names(c.deps.removed))}`] : [])]);
  lines.push("", paint("dim", "What is built while it runs, or downloaded later, does not show here."), `Every item with its line in the code: ${clean(r.url)}`, "");
  return lines.join("\n");
}

export async function diff(api, [word, to], opts) {
  const p = packageOf(word);
  if (!p) throw new Error("Usage: duom diff <package>[@<version you use>] [<newer version>]\n\n  npx @duom/cli diff tavily-mcp@0.2.9\n  npx @duom/cli diff mcp-server-git==0.6.2 2026.12.18");
  const q = new URLSearchParams({ package: p.key, client: "cli", ...(p.from && { from: p.from }), ...(to && { to }) });
  const r = await api(`/api/v1/changes?${q}`);
  // A new high risk signal ends the command with 1, as `duom check` does: a script can stop an update on it.
  return { text: diffText(r, opts), high: r.first.some((x) => x.severity === "high") };
}
