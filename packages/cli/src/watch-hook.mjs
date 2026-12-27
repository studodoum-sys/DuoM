// What `duom watch` runs when Claude Code starts: once a day per folder it checks your MCP servers, and it speaks only when
// there is a problem it has not told you about. Runs as a copy in ~/.duom/watch, so it never downloads or updates itself.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { api } from "./api.mjs";
import { auditQueries, collect, findings, lookup, plural, recommend, signalsFor } from "./audit.mjs";

export const watchDir = (home) => join(home, ".duom", "watch");
const stateFile = (home) => join(watchDir(home), "state.json");
// A message at the start is easy to miss, so a problem is told on three days, then left to `duom audit`.
const TIMES = 3;

// {day, checked: {folder: hash of the servers}, failedAt, told: {problem: [times, last day]}}
export function readState(home) {
  try {
    return JSON.parse(readFileSync(stateFile(home), "utf8"));
  } catch {
    return {};
  }
}
function save(home, state) {
  mkdirSync(watchDir(home), { recursive: true });
  const tmp = `${stateFile(home)}.${process.pid}`; // two sessions can start at once
  writeFileSync(tmp, JSON.stringify(state));
  renameSync(tmp, stateFile(home));
}

// Every high or medium problem, with ids that stay the same from day to day (a new advisory on the same package is a new id).
function problemsIn(found, results) {
  return found.flatMap((f, i) =>
    signalsFor(f, results[i]).flatMap((s) => {
      const [bad] = findings(f, results[i], [s]).filter((b) => b.level !== "update");
      if (!bad) return [];
      const who = /^local\.(key|open-)/.test(s.ruleId) ? `${f.file} ${f.name}` : (f.id.key ?? f.name);
      const advisories = s.ruleId === "local.vuln" ? results[i].vulns : (s.evidence?.match(/\b(?:GHSA|CVE|PYSEC|MAL)-[\w-]+/g) ?? [s.ruleId]);
      return [{ name: f.name, tool: f.tool, title: bad.title, fix: bad.notes.find(([label]) => label === "Fix")?.[1], ids: advisories.map((a) => `${who} ${a}`) }];
    }),
  );
}

// Returns the message to show, or null. baseline: only learn what is there now and return how many problems that is; throws when
// DuoM does not answer.
export async function run(ask, { baseline = false, now = Date.now(), ...ctx }) {
  const state = readState(ctx.home);
  const today = new Date(now).toDateString();
  if (!baseline && Math.abs(now - (state.failedAt ?? 0)) < 3_600_000) return null;
  const { found } = collect(ctx);
  const servers = createHash("sha256").update(JSON.stringify(auditQueries(found).map((x) => x.q))).digest("hex");
  const checked = state.day === today ? state.checked : {};
  if (!baseline && checked[ctx.cwd] === servers) return null;

  const { results, offline } = await lookup(ask, found);
  if (offline) {
    if (baseline) throw new Error(`DuoM could not be reached (${offline}). Nothing was changed. Try again in a moment.`);
    if (!results.some(Boolean) && !found.some((f) => f.viaAnswer)) {
      save(ctx.home, { ...state, failedAt: now });
      return null;
    }
  }
  await recommend(ask, found, results);
  const told = { ...state.told };
  const news = problemsIn(found, results).filter(({ ids }) => {
    const due = ids.some((id) => (told[id]?.[0] ?? 0) < TIMES && told[id]?.[1] !== today);
    if (due || baseline) for (const id of ids) told[id] = [baseline ? TIMES : (told[id]?.[0] ?? 0) + 1, today];
    return due;
  });
  // Remember warnings already shown, but leave an incomplete folder due for retry.
  save(ctx.home, offline ? { ...state, failedAt: now, told } : { day: today, checked: { ...checked, [ctx.cwd]: servers }, told });
  if (baseline) return news.length;
  if (!news.length) return null;
  // Names come from config files and texts from a server: nothing in them may redraw the terminal.
  const line = (p) => `  ${p.name} (${p.tool}): ${p.title}${p.fix ? `. ${p.fix}` : ""}`.replace(/\p{Cc}/gu, " ").slice(0, 300);
  return [`DuoM found ${plural(news.length, "new problem")} in your MCP servers:`, ...news.slice(0, 3).map(line), ...(news.length > 3 ? [`  and ${news.length - 3} more`] : []), "To see everything: npx @duom/cli audit"].join("\n");
}

async function main() {
  // `claude -p` and the SDK show no message, so a problem told there would be lost.
  if (process.env.CLAUDE_CODE_ENTRYPOINT?.startsWith("sdk")) return;
  let cwd = process.cwd();
  try {
    cwd = JSON.parse(readFileSync(0, "utf8")).cwd ?? cwd;
  } catch {
    // Started by hand, or no input: the current folder.
  }
  const limited = (path, body) => Promise.race([api(path, { ...body, from: "watch" }), new Promise((_, no) => setTimeout(no, 4000, new Error("no answer in 4 seconds")))]);
  const message = await run(limited, { home: homedir(), cwd });
  if (message) writeFileSync(1, JSON.stringify({ systemMessage: message }));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Never in the way of starting to work: any failure is silent, and `duom audit` shows what is wrong.
  await main().catch(() => {});
  process.exit(0);
}
