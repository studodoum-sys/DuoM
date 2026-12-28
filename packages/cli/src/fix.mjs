import { randomUUID } from "node:crypto";
import { advisory, behind, collect, findings, lookup, malwareAdvice, plural, publishedAgo, recommend, signalsFor, sinceMaker, specOf, stateOf, versionFix } from "./audit.mjs";
import { changeVersions, writeWithBackup } from "./files.mjs";

function showGains(say, gains) {
  const strings = (list) => Array.isArray(list) && list.every((v) => typeof v === "string");
  if (!strings(gains?.hosts) || !strings(gains.runs)) return;
  const clean = (v) => v === "*" ? "one decided while it runs" : v.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "").slice(0, 64);
  if (!gains.hosts.length && !gains.runs.length) say("    nothing new to connect to or run in its code");
  for (const [label, list] of [["address", gains.hosts], ["program", gains.runs]]) {
    if (list.length) say(`    new ${label}: ${list.slice(0, 3).map(clean).join(", ")}${list.length > 3 ? ` (+${list.length - 3} more)` : ""}`);
  }
}

export async function fix(api, ctx = {}) {
  const say = (line) => (ctx.log ?? console.log)(line.replace(/\p{Cc}/gu, " "));
  const { found, problems } = collect(ctx);
  if (!found.length && !problems.length) {
    say("No MCP servers found in the settings of your AI tools or in this folder, so there is nothing to fix.");
    return 0;
  }
  const { results, offline } = await lookup(api, found);
  const invalidIds = (ids) => ids != null && (!Array.isArray(ids) || ids.some((v) => typeof v !== "string"));
  const invalid = (a, id) => a && (a.error || a.state === "failed" || invalidIds(a.vulns) ||
    invalidIds(a.release?.vulns) || (a.vulns?.length && a.version !== id.version));
  const missed = new Set();
  for (const [i, f] of found.entries()) {
    if (invalid(results[i], f.id)) results[i] = null;
    if (invalid(f.viaAnswer, f.id.via)) f.viaAnswer = null;
    const { key, version } = f.id.via ?? f.id;
    const answer = f.id.via ? f.viaAnswer : results[i];
    if (f.id.key?.startsWith("url:") && !results[i]) missed.add(f);
    if (/^(npm|pypi):/.test(key) && (!answer || (version && (f.id.installed || specOf(f.server, key)) && answer.vulns == null))) missed.add(f);
  }
  if (offline && !found.some((f, i) => results[i] || f.viaAnswer)) {
    say("The check failed. DuoM did not answer correctly. Nothing was changed. Try again later.");
    return 1;
  }
  const failed = await recommend(api, found, results, behind);
  const unchecked = [];
  const files = new Map();
  const gains = new Map();
  const makerOnly = new Map();
  let other = false;
  let status = problems.length ? 1 : 0;
  for (const p of problems) say(`Skipped ${p.split(": could not read")[0]} (could not read it).`);
  for (const [i, f] of found.entries()) {
    const r = results[i];
    const answer = f.id.via ? f.viaAnswer : r;
    const pin = f.id.via ? f.viaPin : f.pin;
    const bad = [r, r?.release, f.viaAnswer, f.viaAnswer?.release]
      .flatMap((a) => a?.vulns ?? []).find((v) => v.startsWith("MAL-"));
    if (bad) {
      say(`Malware (${bad}): ${malwareAdvice(f.name)} ${advisory(bad)}`);
      status = 1;
      continue;
    }
    if (missed.has(f) || failed.has(f)) {
      unchecked.push(f.name);
      status = 1;
      continue;
    }
    if (!answer?.vulns?.length) {
      other ||= findings(f, r, signalsFor(f, r)).length > 0;
      continue;
    }
    const change = versionFix(f, r);
    if (!change) {
      other = true;
      if (pin === null) say(`${f.name}: No fixed version exists yet.`);
      else if (f.id.installed) {
        say(`${f.name}: fix can't change a program installed on this computer. Update ${f.id.installed.name} from ${f.id.version} to ${pin.version} yourself. (${answer.vulns[0]}) ${advisory(answer.vulns[0])}`);
        status = 1;
      }
      continue;
    }
    if (!files.has(f.file)) {
      const { file, tool, scope, format, key } = f;
      files.set(file, { tool, scope, entry: { kind: "fix", format, key, changes: [] } });
    }
    change.advisory = answer.vulns[0];
    if (Array.isArray(answer.makerOnly) && answer.makerOnly.includes(change.advisory)) makerOnly.set(change, publishedAgo(sinceMaker([change.advisory], answer.makerSince)));
    files.get(f.file).entry.changes.push(change);
    gains.set(change, pin.gains);
  }
  if (unchecked.length) say(`Could not check: ${unchecked.join(", ")}. Try again later.`);
  if (!files.size) {
    if (status) return status;
    const part = found.map((f, i) => ({ f, ...stateOf(f, results[i], signalsFor(f, results[i]), false) })).filter((x) => !x.full);
    say(`Nothing to fix. Looked at ${plural(found.length, "MCP server")} in ${[...new Set(found.map((f) => f.tool))].join(", ")}.`);
    say([[found.length - part.length, "without a known problem that a version change fixes"], [part.length, "not fully checked"]].filter(([n]) => n).map((x) => x.join(" ")).join(", ") + (part.length ? ":" : "."));
    const same = ({ f, state }) => f.name + state; // often set up in several tools
    for (const [i, x] of part.entries()) {
      if (part.findIndex((y) => same(y) === same(x)) < i) continue;
      say(`  ${x.f.name} (${[...new Set(part.filter((y) => same(y) === same(x)).map((y) => y.f.tool))].join(", ")}): ${x.state.replace(/^not checked: /, "")}`);
      if (x.f.id.local && x.f.id.installed) say(`    To check it: npx @duom/cli check ${x.f.id.installed.check}`);
    }
    say(`${other ? "See the other findings" : "See every detail"}: npx @duom/cli audit`);
    return status;
  }
  let count = 0;
  for (const [file, { tool, scope, entry }] of files) {
    say(`${tool} ${file}${scope === "project" ? " (others who use this project get this change too)" : ""}`);
    for (const c of entry.changes) {
      say(`  ${c.name}${c.where ? " in " + c.where : ""}: ${c.from} -> ${c.to} (${c.advisory}) ${advisory(c.advisory)}`);
      if (makerOnly.has(c)) say(`    from its maker's own advisory, not on OSV (the public list) yet${makerOnly.get(c)}`);
      showGains(say, gains.get(c));
      count++;
    }
  }
  if (!ctx.yes && !ctx.tty) {
    say("No terminal to confirm in. Re-run with --yes after reading the list above.");
    return 1;
  }
  if (!ctx.yes && await ctx.ask(count === 1 ? "Change this version? [y/N] " : `Change these ${plural(count, "version")}? [y/N] `) !== "y") {
    say("Cancelled. Nothing was changed.");
    return 1;
  }
  const group = randomUUID();
  const tools = new Set();
  for (const [file, { tool, entry }] of files) {
    try {
      const { text, changed, skipped } = changeVersions(file, entry);
      for (const name of skipped) say(`Skipped ${name} in ${file}. Its argument changed.`);
      if (!changed.length) continue;
      writeWithBackup(file, text, { group, item: tool, cwd: ctx.cwd ?? process.cwd() }, ctx.home, { ...entry, changes: changed });
      for (const c of changed) say(`Changed ${c.name} in ${file}: ${c.from} -> ${c.to}`);
      tools.add(tool);
    } catch {
      say(`Skipped ${file}. Could not verify or save the changes.`);
      status = 1;
    }
  }
  if (tools.size) {
    say(`Restart ${[...tools].join(", ")} to use the new version.`);
    say("Undo with: npx @duom/cli undo");
  }
  return status;
}
