import assert from "node:assert/strict";
import { test } from "node:test";
import { requiredSkills } from "./skill-needs.ts";

test("a skill that hands over to another one names it", () => {
  assert.deepEqual(requiredSkills('Call the Skill tool with "grilling".', "grill-me"), ["grilling"]);
  assert.deepEqual(requiredSkills('Call the Skill tool twice, for "grilling" and "domain-modeling".', "grill-with-docs"), ["grilling", "domain-modeling"]);
  assert.deepEqual(requiredSkills("> **PREREQUISITE:** Load the following skills to execute this recipe: `gws-docs`, `gws-gmail`", "x"), ["gws-docs", "gws-gmail"]);
  assert.deepEqual(requiredSkills("**REQUIRED SUB-SKILL:** load superpowers:test-driven-development now", "executing-plans"), ["test-driven-development"]);
});

test("a tip, an example in a code block and its own name do not count", () => {
  assert.deepEqual(requiredSkills("For a full review, use the **copy-editing** skill after your draft.", "copywriting"), []);
  assert.deepEqual(requiredSkills('```md\nCall the Skill tool with "tdd".\n```\ntext', "x"), []);
  assert.deepEqual(requiredSkills('Call the Skill tool with "x" again.', "x"), []);
});
