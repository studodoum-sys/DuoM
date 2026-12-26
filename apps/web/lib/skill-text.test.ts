import { test } from "node:test";
import assert from "node:assert/strict";
import { classifySkill, plainSummary } from "./skill-text.ts";

test("card summary drops sentences written to the agent", () => {
  assert.equal(plainSummary("VitePress static site generator powered by Vite and Vue. Use when building documentation sites."), "VitePress static site generator powered by Vite and Vue.");
  assert.equal(plainSummary("Helps users discover and install agent skills. Use when the user asks how to do X. This skill should be used for Y."), "Helps users discover and install agent skills.");
  assert.equal(plainSummary("Use when writing a PR body."), "Writing a PR body."); // nothing else to show: drop the head only
  assert.equal(plainSummary("You MUST use this before any creative work - creating features."), "Any creative work - creating features.");
  assert.equal(plainSummary("When the user wants to write or rewrite page copy (homepage, landing)."), "Write or rewrite page copy (homepage, landing).");
  assert.equal(plainSummary("Writes release notes. When the user asks for a changelog, use this."), "Writes release notes.");
  assert.equal(plainSummary("Next.js 16 patterns for apps. Use when building."), "Next.js 16 patterns for apps.");
  assert.equal(plainSummary("VitePress로 문서 사이트를 만듭니다. 문서 사이트를 만들 때 사용하세요."), "VitePress로 문서 사이트를 만듭니다.");
  assert.equal(plainSummary("다차원 코드 리뷰를 수행합니다. 모든 변경 사항을 병합하기 전에 사용하세요."), "다차원 코드 리뷰를 수행합니다.");
  assert.equal(plainSummary("VitePress でドキュメントサイトを作ります。ドキュメントを書くときに使用します。"), "VitePress でドキュメントサイトを作ります。");
  assert.equal(plainSummary("用 VitePress 构建文档站点。在编写文档时使用。"), "用 VitePress 构建文档站点。");
});

test("card summary drops what the skill is not for, other skills to load, and trigger lists", () => {
  assert.equal(plainSummary("Audits a page for SEO. Not for paid ads. Do NOT load it for copy. For new copy, see copywriting. Also use when traffic drops."), "Audits a page for SEO.");
  assert.equal(plainSummary("Designs tables.\n**Trigger when user asks to:**\n- Design a schema\n- Pick a data type.\nCovers constraints."), "Designs tables. Covers constraints.");
  assert.equal(plainSummary("When the user wants to plan content, or asks which topic to pick: topic clusters, calendars. For ads, see ads."), "Plan content: topic clusters, calendars.");
  assert.equal(plainSummary("대화형 마법사를 생성합니다. 단순 작업에는 호출하지 마세요. '설정해줘' 같은 요청 시 트리거됩니다. 카피의 경우 copywriting을 참조하세요."), "대화형 마법사를 생성합니다.");
  assert.equal(plainSummary("사용자가 PDF 파일을 다룰 때 이 스킬을 사용하세요. 이미지에는 사용하지 마세요."), "PDF 파일을 다룰 때 사용합니다.");
  assert.equal(plainSummary("웹훅 트리거를 만들고 Postgres를 사용합니다."), "웹훅 트리거를 만들고 Postgres를 사용합니다."); // describes the skill, not when to load it
});

test("skills about writing code go to developer tools, not to whatever word comes first", () => {
  assert.equal(classifySkill("code-review", "Review the changes since a fixed point (commit, branch, tag, or merge-base) with agents."), "dev");
  assert.equal(classifySkill("tdd", "Test-driven development. Use when the user wants to build features or fix bugs test-first."), "dev");
  assert.equal(classifySkill("to-tickets", "Break a plan, spec, or the current conversation into a set of tracer-bullet tickets."), "dev");
  assert.equal(classifySkill("agent-browser", "Browser automation CLI for AI agents. Use when the user needs to interact with websites."), "browser");
  assert.equal(classifySkill("frontend-design", "Guidance for distinctive, intentional visual design when building new UI."), "design");
  assert.equal(classifySkill("copywriting", "Write or rewrite marketing copy for a homepage or landing page."), "marketing");
});

test("a skill's name and first sentence decide its category, not a word further down", () => {
  assert.equal(classifySkill("xlsx", "Use this skill any time a spreadsheet is involved. Also for data pasted from a database."), "files");
  assert.equal(classifySkill("deprecation-and-migration", "Manages deprecation and migration. Use when a database schema or SQL changes."), "dev");
  assert.equal(classifySkill("cold-email", "Write B2B cold emails."), "marketing");
  assert.equal(classifySkill("bigquery-basics", "Manages datasets, tables, and jobs in BigQuery."), "database");
  assert.equal(classifySkill("offers", "When the user wants to improve the offer itself: bonuses, payment plans.", "coreyhaines31/marketingskills"), "marketing");
  assert.equal(classifySkill("gke-networking", "Configures networking on GKE.", "google/skills"), "cloud");
  assert.equal(classifySkill("idea-box", "Turns a hunch into a one-page brief. Reads your Postgres tables."), "database"); // the later sentences before "Other"
});
