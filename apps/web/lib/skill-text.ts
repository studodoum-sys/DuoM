import { classify } from "./categories.ts";

// Skill descriptions (SKILL.md frontmatter) are written for the agent: "Does X. Use when the user asks for Y." People
// browsing cards need the first part only. Sentences that tell the agent when to load the skill are dropped, in English
// and in the Korean, Japanese and Chinese translations; a description that is nothing but such sentences stays whole.
const TO_AGENT = [
  /^(use|invoke|trigger|load|call|apply)\b/i,
  /^(triggers?|when to use|mention|even if|concrete triggers|tasks include)\b/i,
  /^(also|always|only|never|make sure to|prefer) (use|invoke|trigger|load|activate|cover|call|run|read)s?\b/i,
  /^(activate[sd]?|applies|applicable|used|relevant) (when|whenever|to|on|if|by)\b/i,
  /^when(ever)? (the )?(user|you)\b/i,
  /^if (the|a|you)\b/i,
  /^this skill (should|must|is (meant|designed) to) be used\b/i,
  /^(you|claude|the agent|agents?) (must|should|always)\b/i,
  /(때|경우|상황|시|작업에)[^.!?]*(사용|호출|쓰|로드|적용|활성화)(하세요|합니다|해요|하십시오|됩니다)/,
  /(사용|활용|호출|로드|활성화|트리거|적용)(하세요|하십시오|해야 합니다)\.?$/,
  /트리거(됩니다|되지|하지)|^트리거( 문구| 키워드| 조건)?( 포함)?\s*[:–-]/,
  /해당(됩니다|합니다|됨|함)\.?$|답변하세요\.?$/,
  /(とき|時|場合|際)[^。]*(使用|使って|使う|呼び出)/,
  /(时|时候|情况下|场景)[^。]*(使用|调用)/,
];
// What the skill is not for, and which other skill to load instead: never a summary, even when nothing else is left.
const ELSEWHERE = [
  /^(not|do not|don['’]?t|never|skip|avoid)\b/i,
  /^for [^.]*\b(see|use|load|prefer|invoke)\b/i,
  /(하지|지) (마세요|마십시오|말 것|않습니다)\.?$/,
  /(참조|참고)(하세요|하십시오|합니다)?\)?\.?$|^[^.]*(제외됩니다|건너뛰세요|건너뜁니다)/,
];
const has = (rules: RegExp[], s: string) => rules.some((r) => r.test(s.replace(/^[\s*_>#(]+/, "")));
const sentences = (d: string) => d.split(/(?<=[.!?:])\s*\n+\s*|\s*\n+\s*(?=[-*•]\s)|(?<=[.!?])\s+(?=\S)|(?<=[。！？])/).filter((s) => s.trim());

// A description that is nothing but agent text loses its instruction head instead: "When the user wants to write page
// copy" reads "Write page copy".
const HEAD = /^(?:(?:must|always) use when|use only when|use this skill to|(?:you must|always) use this(?: skill)? (?:before|for|when)|(?:use|invoke|load|trigger)(?: this(?: skill)?)? (?:when(?:ever)?|any time|for|before)(?: the user (?:wants|asks|needs)(?: to| for)?)?|when(?:ever)? the user (?:wants|asks|needs)(?: to| for)?)\s+/i;

// Its first sentence says what it does, though to the agent: what follows are rules, not a summary.
const WANTS = /^(?:use this(?: skill)? )?when(?:ever)? the user (?:wants|needs)\b/i;
// Hangs on the sentence before it: the bullets under "Trigger when:", "This includes …".
const GOES_WITH = /^\s*(?:[-*•]\s|(?:this|these) (?:means?|includes?|covers?)\b|여기에는 |이는 )/i;

export function plainSummary(d: string): string {
  const about = sentences(d).filter((s) => !has(ELSEWHERE, s));
  let dropped = false;
  const kept = WANTS.test(about[0] ?? "") ? [] : about.filter((s) => {
    if (!(dropped && GOES_WITH.test(s))) dropped = has(TO_AGENT, s);
    return !dropped;
  });
  if (kept.length) return kept.join(" ").replace(/([。！？]) /g, "$1").trim();
  // "or asks which headline to lead with" and "사용자가 …" speak about the reader to the agent.
  const rest = (about[0] ?? d).trim()
    .replace(HEAD, "")
    .replace(/,? or asks (?:[^:]*(?=:)|.*(?=\.$))/i, "")
    .replace(/^사용자가 /, "")
    .replace(/(이 스킬을 )?(사용|호출)(하세요|하십시오)/, "사용합니다");
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

// Skills are mostly about writing software, and the MCP keyword list (lib/categories.ts) sent many of them to a broad
// bucket for a passing word: a code review skill to "AI" for saying "agents", TDD to "Other". The MCP list still decides,
// on the summary rather than the agent text; only a skill it puts in a broad bucket is moved to design or developer
// tools when its words say so.
const BROAD = new Set(["other", "ai", "files", "productivity", "search", "memory", "system"]);
const DESIGN = /\b(ui|ux|visual design|web design|frontend design|design systems?|css|tailwind|typography|shadcn)\b/;
const DEV = /\b(code|coding|codebase|tests?|tdd|test-driven|unit tests?|debug\w*|bugs?|refactor\w*|commits?|branch\w*|pull requests?|prs?|git|reviews?|specs?|tickets?|architecture|implement\w*|prototyp\w*|typescript|javascript|python|rust|golang|java|kotlin|swift|dart|flutter|csharp|dotnet\w*|mstest|xunit|blazor|maui|react|vue|svelte|next\.?js|apis?|sdks?|programming|software|engineering|scaffold\w*|lint\w*|compil\w*|backend|frontend|migrations?|mvvm|domain model\w*|mcp servers?)\b/;

// What the skills' own names say, before the MCP list, whose words are about services.
const NAMED: [string, RegExp][] = [
  ["files", /\b(xlsx|pptx|docx|pdf|slides|spreadsheets?|presentations?)\b/],
  ["marketing", /\b(cold email|revops|copywriting|outreach|churn|seo|gtm|google analytics|google ads)\b/],
  ["design", /\b(theme|canvas|brand|algorithmic art|artifacts|web design|ui|shadcn|unocss)\b/],
  ["database", /\bfirestore\b/],
  ["security", /\b(codeql|semgrep|sarif|fuzz\w*|sanitizer|vulnerability|hardening)\b/],
  ["dev", /\b(deprecation|react|nextjs|python|swift\w*|skills|skill creator|mcp builder|wizard|worktrees?|tdd|tests?|testing|debugging)\b/],
];

// Repositories about one subject: it decides where the name and the first sentence only have broad words.
const HOME: Record<string, string> = {
  "coreyhaines31/marketingskills": "marketing",
  "dotnet/skills": "dev", "flutter/agent-plugins": "dev", "expo/skills": "dev", "antfu/skills": "dev", "mattpocock/skills": "dev", "obra/superpowers": "dev",
  "addyosmani/agent-skills": "dev", "lambdatest/agent-skills": "dev", "clerk/skills": "dev", "prisma/skills": "database", "convex/agent-skills": "database", "timescale/pg-aiguide": "database",
  "neondatabase/agent-skills": "database", "duckdb/duckdb-skills": "database", "dbt-labs/dbt-agent-skills": "database", "google/skills": "cloud",
  "microsoft/skills": "cloud", "microsoftdocs/agent-skills": "cloud", "render-oss/skills": "cloud", "pulumi/agent-skills": "cloud", "cloudflare/skills": "cloud", "firebase/agent-skills": "cloud",
  "tencentcloudbase/cloudbase-ai-toolkit": "cloud", "huggingface/skills": "ai",
  "grafana/skills": "monitoring", "elastic/agent-skills": "monitoring", "trailofbits/skills": "security", "googleworkspace/cli": "productivity", "twilio/ai": "productivity",
  "n8n-io/skills": "system", "algolia/skills": "search", "firecrawl/skills": "browser", "elevenlabs/skills": "media", "google-labs-code/stitch-skills": "design",
};

export function classifySkill(slug: string, description: string, repo = ""): string {
  const name = slug.replace(/-/g, " ").toLowerCase();
  const home = HOME[repo.toLowerCase()];
  if (home === "marketing") return home; // its skills are all marketing; "image", "ads" and "emails" say otherwise
  const own = NAMED.find(([, re]) => re.test(name));
  if (own) return own[0];
  const named = classify(name); // the name says it best: "agent-browser" is about browsers, whatever its text mentions
  if (named !== "other") return named;
  // Then its first sentence: later ones list everything it touches, and one "database" there put a spreadsheet skill in Databases.
  const lead = plainSummary(description).replace(/\([^)]*\)/g, "").split(/(?<=[.!?。！？])\s/)[0].toLowerCase();
  const first = classify(lead);
  if (!BROAD.has(first)) return first;
  if (home) return home;
  const t = `${name} ${lead}`;
  if (DESIGN.test(t)) return "design";
  if (DEV.test(t)) return "dev";
  if (first !== "other") return first;
  // Nothing in the first sentence: the rest of the text is still better than "Other".
  const rest = classify(plainSummary(description));
  if (rest !== "other") return rest;
  const all = classify(description);
  return all === "other" && /scientific/.test(repo) ? "search" : all; // research tools and databases: "Search & knowledge"
}
