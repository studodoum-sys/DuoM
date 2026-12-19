import { test } from "node:test";
import assert from "node:assert/strict";
import { classifySkill, plainSummary } from "./skill-text.ts";

test("card summary drops sentences written to the agent", () => {
  assert.equal(plainSummary("VitePress static site generator powered by Vite and Vue. Use when building documentation sites."), "VitePress static site generator powered by Vite and Vue.");
  assert.equal(plainSummary("Helps users discover and install agent skills. Use when the user asks how to do X. This skill should be used for Y."), "Helps users discover and install agent skills.");
  assert.equal(plainSummary("Use when writing a PR body."), "Use when writing a PR body."); // nothing else to show: keep it
  assert.equal(plainSummary("Next.js 16 patterns for apps. Use when building."), "Next.js 16 patterns for apps.");
  assert.equal(plainSummary("VitePress로 문서 사이트를 만듭니다. 문서 사이트를 만들 때 사용하세요."), "VitePress로 문서 사이트를 만듭니다.");
  assert.equal(plainSummary("다차원 코드 리뷰를 수행합니다. 모든 변경 사항을 병합하기 전에 사용하세요."), "다차원 코드 리뷰를 수행합니다.");
  assert.equal(plainSummary("VitePress でドキュメントサイトを作ります。ドキュメントを書くときに使用します。"), "VitePress でドキュメントサイトを作ります。");
  assert.equal(plainSummary("用 VitePress 构建文档站点。在编写文档时使用。"), "用 VitePress 构建文档站点。");
});

test("skills about writing code go to developer tools, not to whatever word comes first", () => {
  assert.equal(classifySkill("code-review", "Review the changes since a fixed point (commit, branch, tag, or merge-base) with agents."), "dev");
  assert.equal(classifySkill("tdd", "Test-driven development. Use when the user wants to build features or fix bugs test-first."), "dev");
  assert.equal(classifySkill("to-tickets", "Break a plan, spec, or the current conversation into a set of tracer-bullet tickets."), "dev");
  assert.equal(classifySkill("agent-browser", "Browser automation CLI for AI agents. Use when the user needs to interact with websites."), "browser");
  assert.equal(classifySkill("frontend-design", "Guidance for distinctive, intentional visual design when building new UI."), "design");
  assert.equal(classifySkill("copywriting", "Write or rewrite marketing copy for a homepage or landing page."), "marketing");
});
