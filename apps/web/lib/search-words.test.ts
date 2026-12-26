import assert from "node:assert/strict";
import { test } from "node:test";
import { searchPhrase, searchWords, TITLE_LEAD } from "./search-words.ts";

test("Korean, Japanese and Chinese words also mean their English name", () => {
  assert.equal(searchPhrase("노션"), "notion");
  assert.equal(searchPhrase("구글 캘린더"), "google calendar");
  assert.equal(searchPhrase("データベース"), "database");
  assert.deepEqual(searchWords("가나다"), [{ text: "가나다" }]); // unknown: searched as typed, in the translations
});

test("decomposed Korean (typed on a Mac) is the same word", () => assert.equal(searchPhrase("노션".normalize("NFD")), "notion"));

test("words that fit every item are dropped, unless nothing else is left", () => {
  assert.equal(searchPhrase("노션 연결"), "notion");
  assert.equal(searchPhrase("slack MCP server"), "slack");
  assert.equal(searchPhrase("mcp server"), "mcp server");
});

test("the subject of a title, without a leading MCP", () => {
  const subject = (t: string) => t.replace(new RegExp(TITLE_LEAD, "i"), "");
  assert.deepEqual(["MCP for Blender", "MCP Server for MySQL", "MCP Atlassian", "mcp-obsidian", "Mcpify", "Browser MCP"].map(subject), ["Blender", "MySQL", "Atlassian", "obsidian", "Mcpify", "Browser MCP"]);
});

test("a word like an object method is not a translation", () => assert.deepEqual(searchWords("constructor"), [{ text: "constructor" }]));
