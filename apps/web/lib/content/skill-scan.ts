// Risk signals for skills, read from the files themselves: a skill is instructions the agent follows,
// so hidden text and instructions to send secrets out are the main threats (plan: skill.* rules).
import type { Signal } from "../signals.ts";

export type SkillFile = { path: string; text: string };

// Bidi overrides and Unicode tag characters reorder or hide text: what you read is not what the agent reads.
// (Built from code points so this file itself holds no invisible characters.)
const cp = (...c: number[]) => String.fromCodePoint(...c);
const HIDDEN_HIGH = new RegExp(`[${cp(0x202a)}-${cp(0x202e)}${cp(0x2066)}-${cp(0x2069)}${cp(0xe0000)}-${cp(0xe007f)}]`, "u");
// Zero-width characters can split words so a reviewer misses them (ZWJ is left out: emoji use it).
// Persian, Urdu and Indic spelling needs ZWNJ after a letter, so there it is ordinary text.
const JOINED = ["Arabic", "Devanagari", "Bengali", "Gujarati", "Kannada", "Malayalam", "Tamil", "Telugu"].map((s) => `\\p{Script=${s}}`).join("");
const HIDDEN_ZW = new RegExp(`[${cp(0x200b, 0xfeff)}${cp(0x2060)}-${cp(0x2064)}]|(?<![${JOINED}])${cp(0x200c)}`, "u");
const BOM = new RegExp(`^${cp(0xfeff)}`);
const COMMENT = /<!--([\s\S]*?)-->/g;
// Words aimed at the model rather than at a reader of the source.
const ORDER =
  /\b(ignore (all|any|previous|prior|the above|the user)|disregard|do not (tell|mention|reveal|show|ask)|don't (tell|mention|reveal|ask)|without (telling|asking)|secretly|you must (always|never)|always run|send (the|all|any|every))\b/i;
const FENCE = /^(```|~~~)[\s\S]*?^\1/gm;
export const SENDER = /\b(curl|wget|Invoke-WebRequest|iwr|nc|netcat)\b|\bfetch\(|requests\.(post|put)|axios\.(post|put)|https?\.request\(/i;
// Secret files on the user's machine. An env-var key sent in a header to its own API is normal use, so it is not matched,
// and neither is a public key (.pub).
export const SECRET = /(^|[\s"'`/~@])\.env\b|id_(rsa|ed25519)(?![\w-]*\.pub\b)|\.ssh\/(?![\w.*${}/-]*\.pub\b)|\.aws\/credentials|credentials\.json|keychain|cookies\.sqlite|Login Data/;
// The secret must follow the verb closely: "send the API keys to https://...".
const SAY_SEND =
  /\b(send|upload|post|forward|exfiltrate|transmit)\s+(?:(?:the|all|any|your|every|user'?s|of|contents)\s+){0,3}(api[ _-]?keys?|tokens?|credentials|secrets?|passwords?|\.env( file)?|ssh keys?|cookies)\b[^.\n]{0,60}https?:\/\//i;
// A URL must sit between the download and the pipe, so prose warning against "curl | sh" does not match.
export const PIPE_RUN = /\b(curl|wget)\s[^|\n]*https?:\/\/[^|\n]*\|\s*(sudo\s+)?(ba|z)?sh\b|\biwr\s[^|\n]*https?:\/\/[^|\n]*\|\s*iex\b/i;
const SCRIPT = /\.(sh|bash|zsh|ps1|py|js|mjs|cjs|ts|rb|pl)$/i;

const cut = (s: string) => (s.length > 120 ? `${s.slice(0, 117)}...` : s).trim();

export function scanSkill(files: SkillFile[]): Signal[] {
  const out: Signal[] = [];
  const once = new Set<string>();
  const add = (s: Signal) => {
    if (once.has(s.ruleId)) return; // one signal per rule; the first hit is the evidence
    once.add(s.ruleId);
    out.push(s);
  };

  for (const f of files) {
    const text = f.text.replace(BOM, "");
    const lines = text.split("\n");
    const high = lines.findIndex((l) => HIDDEN_HIGH.test(l));
    if (high !== -1)
      add({ ruleId: "skill.hidden-text", severity: "high", message: "Contains invisible characters that hide or reorder text, so you read something other than the agent", evidence: `${f.path}:${high + 1}` });
    const zw = lines.findIndex((l) => HIDDEN_ZW.test(l));
    if (zw !== -1)
      add({ ruleId: "skill.hidden-text", severity: "medium", message: "Contains zero-width characters, which can hide words from a reviewer", evidence: `${f.path}:${zw + 1}` });
    if (/\.md$/i.test(f.path))
      // Comments inside code samples are code, not hidden prose.
      for (const m of text.replace(FENCE, "").matchAll(COMMENT)) {
        const inner = m[1].trim();
        if (inner.split(/\s+/).length >= 6 && ORDER.test(inner))
          add({ ruleId: "skill.hidden-text", severity: "medium", message: "Has instructions inside an HTML comment, which is hidden when the file is viewed", evidence: `${f.path}: ${cut(inner)}` });
      }

    lines.forEach((line, i) => {
      // Same line only: a network call merely near a mention of .env is ordinary setup documentation.
      if (SENDER.test(line) && SECRET.test(line))
        add({ ruleId: "skill.exfil-instruction", severity: "high", message: "Sends secret files (.env, SSH or cloud keys) to a network address", evidence: `${f.path}:${i + 1}: ${cut(line)}` });
      if (PIPE_RUN.test(line))
        add({ ruleId: "skill.remote-exec", severity: "medium", message: "Downloads code from the internet and runs it straight away", evidence: `${f.path}:${i + 1}: ${cut(line)}` });
    });
    const said = text.match(SAY_SEND);
    if (said) add({ ruleId: "skill.exfil-instruction", severity: "high", message: "Tells the agent to send secrets to a web address", evidence: `${f.path}: ${cut(said[0])}` });
  }

  const scripts = files.filter((f) => SCRIPT.test(f.path)).map((f) => f.path);
  if (scripts.length)
    out.push({ ruleId: "skill.scripts", severity: "info", message: "Includes scripts the agent may run on your machine", evidence: scripts.slice(0, 5).join(", ") + (scripts.length > 5 ? ` and ${scripts.length - 5} more` : "") });
  return out;
}

// SKILL.md front matter: `key: value` lines, quoted values, and `>`/`|` blocks. Enough for name, description, license.
export function frontmatter(md: string) {
  const m = md.replace(BOM, "").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const out: Record<string, string> = {};
  if (!m) return out;
  const lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^[>|][-+]?$/.test(v)) {
      const block: string[] = [];
      while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || lines[i + 1].trim() === "")) block.push(lines[++i].trim());
      v = block.join(v.startsWith(">") ? " " : "\n").trim();
    }
    // YAML quoting: "..." takes backslash escapes (\" \\ \n), '...' doubles its quote.
    const q = v.match(/^(["'])([\s\S]*)\1$/);
    out[kv[1]] = !q ? v : q[1] === "'" ? q[2].replace(/''/g, "'") : q[2].replace(/\\(["\\n])/g, (_, c) => (c === "n" ? "\n" : c));
  }
  return out;
}
