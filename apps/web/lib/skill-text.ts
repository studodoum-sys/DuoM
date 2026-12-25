import { classify } from "./categories.ts";

// Skill descriptions (SKILL.md frontmatter) are written for the agent: "Does X. Use when the user asks for Y." People
// browsing cards need the first part only. Sentences that tell the agent when to load the skill are dropped, in English
// and in the Korean, Japanese and Chinese translations; a description that is nothing but such sentences stays whole.
const TO_AGENT = [
  /^(use|invoke|trigger|load|call|apply)\b/i,
  /^(triggers?|when to use)\b/i,
  /^when(ever)? (the )?(user|you)\b/i,
  /^this skill (should|must|is (meant|designed) to) be used\b/i,
  /^(you|claude|the agent|agents?) (must|should|always)\b/i,
  /(때|경우|상황)[^.!?]*(사용|호출|쓰)(하세요|합니다|해요|하십시오)/,
  /(사용|활용|호출)(하세요|하십시오|해야 합니다)\.?$/,
  /(とき|時|場合|際)[^。]*(使用|使って|使う|呼び出)/,
  /(时|时候|情况下|场景)[^。]*(使用|调用)/,
];
const sentences = (d: string) => d.split(/(?<=[.!?])\s+(?=\S)|(?<=[。！？])/).filter((s) => s.trim());

// A description that is nothing but agent text loses its instruction head instead: "When the user wants to write page
// copy" reads "Write page copy".
const HEAD = /^(?:(?:you must|always) use this(?: skill)? (?:before|for|when)|(?:use|invoke|load|trigger)(?: this(?: skill)?)? (?:when(?:ever)?|for|before)(?: the user (?:wants|asks|needs)(?: to| for)?)?|when(?:ever)? the user (?:wants|asks|needs)(?: to| for)?)\s+/i;

export function plainSummary(d: string): string {
  const kept = sentences(d).filter((s) => !TO_AGENT.some((r) => r.test(s.trim())));
  if (kept.length) return kept.join(" ").replace(/([。！？]) /g, "$1").trim();
  const rest = d.trim().replace(HEAD, "");
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

// Skills are mostly about writing software, and the MCP keyword list (lib/categories.ts) sent many of them to a broad
// bucket for a passing word: a code review skill to "AI" for saying "agents", TDD to "Other". The MCP list still decides,
// on the summary rather than the agent text; only a skill it puts in a broad bucket is moved to design or developer
// tools when its words say so.
const BROAD = new Set(["other", "ai", "files", "productivity", "search", "memory", "system"]);
const DESIGN = /\b(ui|ux|visual design|frontend design|design systems?|css|tailwind|typography|shadcn)\b/;
const DEV = /\b(code|coding|codebase|tests?|tdd|test-driven|unit tests?|debug\w*|bugs?|refactor\w*|commits?|branch\w*|pull requests?|prs?|git|reviews?|specs?|tickets?|architecture|implement\w*|prototyp\w*|typescript|javascript|python|rust|golang|java|kotlin|swift|dart|flutter|csharp|dotnet\w*|mstest|xunit|blazor|maui|react|vue|svelte|next\.?js|apis?|sdks?|programming|software|engineering|scaffold\w*|lint\w*|compil\w*|backend|domain model\w*|mcp servers?)\b/;

// What the skills' own names say, before the MCP list, whose words are about services.
const NAMED: [string, RegExp][] = [
  ["files", /\b(xlsx|pptx|docx|pdf|slides|spreadsheets?|presentations?)\b/],
  ["marketing", /\b(cold email|revops|copywriting|outreach|analytics|churn|pricing|launch)\b/],
  ["design", /\b(theme|canvas|brand)\b/],
  ["dev", /\b(migrations?|react|next|nextjs|skills|skill creator|wizard|worktrees?|tdd|tests?|testing|debugging|agents)\b/],
];

export function classifySkill(slug: string, description: string): string {
  const name = slug.replace(/-/g, " ").toLowerCase();
  const own = NAMED.find(([, re]) => re.test(name));
  if (own) return own[0];
  const named = classify(name); // the name says it best: "agent-browser" is about browsers, whatever its text mentions
  if (named !== "other") return named;
  // Then its first sentence: later ones list everything it touches, and one "database" there put a spreadsheet skill in Databases.
  const lead = plainSummary(description).replace(/\([^)]*\)/g, "").split(/(?<=[.!?。！？])\s/)[0].toLowerCase();
  const first = classify(lead);
  if (!BROAD.has(first)) return first;
  const t = `${name} ${lead}`;
  if (DESIGN.test(t)) return "design";
  return DEV.test(t) ? "dev" : first;
}
