// DuoM Check, the GitHub Action (action.yml): the same checks as `duom audit`, for the MCP config files committed to a
// repository. No dependencies, so it runs as is. Needs no token: results are annotations on the files and a job summary.
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { configFiles, coverage, identify, lookup, serversIn, signalsFor } from "../packages/cli/src/audit.mjs";

const LEVELS = ["info", "low", "medium", "high"];
const atLeast = (severity, level) => LEVELS.indexOf(severity) >= LEVELS.indexOf(level);

// Names and commands come from the pull request, so they are untrusted: on one line they can't start a workflow command.
const line = (s) => String(s).replace(/[\p{C}\p{Zl}\p{Zp}]+/gu, " ").slice(0, 300);
const data = (s) => line(s).replace(/%/g, "%25");
const prop = (s) => data(s).replace(/:/g, "%3A").replace(/,/g, "%2C");
const md = (s) => line(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/[\\`*_[\]()|@#!~]/g, "\\$&");

// The config files a repository can hold, wherever they sit in it: [".mcp.json", ".cursor/mcp.json", ...].
export const PROJECT_FILES = configFiles({ home: "/h", cwd: "/r", env: {} })
  .filter((c) => c.scope === "project")
  .map((c) => ({ ...c, file: c.file.replace(/\\/g, "/").slice("/r/".length) }));

export function find(root, tracked) {
  const found = [];
  const problems = [];
  let files = 0;
  for (const path of tracked) {
    const cfg = PROJECT_FILES.find((c) => path === c.file || path.endsWith(`/${c.file}`));
    if (!cfg) continue;
    try {
      // A link could point at any file on the runner.
      if (!lstatSync(join(root, path)).isFile()) continue;
      files++;
      const text = readFileSync(join(root, path), "utf8");
      const lines = text.split("\n");
      for (const s of serversIn(cfg, text))
        if (s.server && typeof s.server === "object") found.push({ ...cfg, ...s, file: path, line: Math.max(0, lines.findIndex((l) => l.includes(JSON.stringify(s.name)) || l.includes(`mcp_servers.${s.name}]`))) + 1, id: identify(s.server) });
    } catch {
      problems.push(path); // the parser's message can quote the file
    }
  }
  return { found, problems, files };
}

// What the action prints, its job summary, and whether the check fails.
export function render({ found, problems, files }, results, offline, failOn) {
  const out = [];
  const rows = [];
  let failed = 0;
  for (const p of problems) out.push(`::warning file=${prop(p)}::Could not read this MCP config file, so it was not checked.`);
  if (offline) out.push(`::warning::DuoM could not be reached for all checks (${data(offline)}). Local checks and available results are shown.`);
  found.forEach((f, i) => {
    const r = results[i];
    const signals = signalsFor(f, r);
    const top = signals[0]?.severity;
    const bad = failOn !== "never" && signals.some((s) => atLeast(s.severity, failOn));
    if (bad) failed++;
    for (const s of signals.filter((s) => atLeast(s.severity, "medium")))
      out.push(`::${failOn !== "never" && atLeast(s.severity, failOn) ? "error" : "warning"} file=${prop(f.file)},line=${f.line},title=${prop(`DuoM: ${f.name}`)}::${data(`${s.message}${s.evidence ? ` (${s.evidence})` : ""}`)}`);
    const known = r?.item ? `[${md(r.item.title)}](${encodeURI(r.item.url)})` : !f.id.key ? "Cannot be looked up" : r ? "Not in the catalog" : "Not looked up";
    const said = signals.slice(0, 4).map((s) => `**${s.severity}** ${md(s.message)}${s.evidence ? ` (${md(s.evidence)})` : ""}`);
    const { level } = coverage(f, r);
    const incomplete = level === "part" ? "Partly checked" : level === "none" ? "Not checked" : "";
    const result = bad ? "Fails" : top && top !== "info" ? "Look" : incomplete || "OK";
    const detail = said.join("<br>") || (incomplete ? "" : "No risk signals found");
    rows.push(`| ${result} | ${md(f.name)}<br>${md(f.file)} | ${known}${incomplete && result !== incomplete ? `<br>${incomplete}` : ""} | ${detail}${signals.length > 4 ? `<br>and ${signals.length - 4} more` : ""} |`);
    out.push(`- ${line(f.name)} (${line(f.file)}): ${[top, incomplete.toLowerCase()].filter(Boolean).join(", ") || "no risk signals"}`);
  });
  const head = found.length ? `${found.length} MCP server${found.length === 1 ? "" : "s"} in ${files} file${files === 1 ? "" : "s"}${failed ? `, ${failed} at or above "${failOn}"` : ""}.` : "No MCP servers found in this repository.";
  out.push(head);
  const summary = ["## DuoM Check", "", head, "", ...(rows.length ? ["| Result | Server | In DuoM | Signals |", "| --- | --- | --- | --- |", ...rows, ""] : []), "Finding no signals does not prove that a server is safe. Only package names, pinned versions and server addresses were sent to [DuoM](https://duom.cloud).", ""].join("\n");
  return { out, summary, failed };
}

export async function check(api, root, failOn) {
  const git = (...args) => execFileSync("git", ["-c", "safe.directory=*", ...args], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
  // Paths from the top of the repository, also when only a folder is checked: GitHub places annotations by them.
  const tracked = git("ls-files", "--full-name", "-z").split("\0").filter(Boolean);
  const at = find(git("rev-parse", "--show-toplevel").trim(), tracked);
  const { results, offline } = await lookup(api, at.found);
  return render(at, results, offline, failOn);
}
