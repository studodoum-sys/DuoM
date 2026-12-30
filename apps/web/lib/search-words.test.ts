import assert from "node:assert/strict";
import { test } from "node:test";
import { CONNECTOR_GOALS } from "./connector-start.ts";
import { FIRST, firstPicks, likePatterns, saysNothing, searchPhrase, searchWords, TITLE_LEAD } from "./search-words.ts";
import { GOALS } from "./start.ts";
import { VENDOR_SERVERS } from "./vendors.ts";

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

test("a search made of such words only says nothing: the plain list answers it (reading every row for “mcp” took over 20 seconds)", () => {
  for (const q of ["mcp", "MCP 서버", "MCP 서버 추천", "ai", "best mcp servers"]) assert.equal(saysNothing(q), true, q);
  for (const q of ["노션 연결", "slack", "만들기", "ai 이미지"]) assert.equal(saysNothing(q), false, q);
});

test("the subject of a title, without a leading MCP", () => {
  const subject = (t: string) => t.replace(new RegExp(TITLE_LEAD, "i"), "");
  assert.deepEqual(["MCP for Blender", "MCP Server for MySQL", "MCP Atlassian", "mcp-obsidian", "Mcpify", "Browser MCP"].map(subject), ["Blender", "MySQL", "Atlassian", "obsidian", "Mcpify", "Browser MCP"]);
});

test("a word like an object method is not a translation", () => assert.deepEqual(searchWords("constructor"), [{ text: "constructor" }]));

test("everyday Korean searches that used to find nothing", () => {
  for (const [q, english] of [
    ["한글 파일", "hwp"], ["한글 문서", "hwp"], ["피피티", "ppt"], ["발표 자료", "presentation"], ["엑셀 자동화", "excel"], ["PDF 파일", "PDF"],
    ["이미지 만들기", "image"], ["그림 그리기", "그림"], ["웹사이트 만들기", "website"], ["홈페이지", "website"], ["일정 관리", "calendar"],
    ["인터넷 검색", "web search"], ["화면 캡처", "screen screenshot"], ["할 일 관리", "todo"], ["캔바", "canva"], ["AI 이미지", "AI image"],
    ["이메일 보내기", "email"], ["블로그 글쓰기", "blog"], ["노션 정리", "notion"], ["카톡", "kakao"], ["기차표", "train ticket"], ["영어 공부", "language learn"],
    ["공부", "study"], ["ブラウザ自動化", "browser automation"], ["浏览器自动化", "browser automation"], ["メモ", "note"], ["笔记", "note"],
  ])
    assert.equal(searchPhrase(q), english, q);
  assert.equal(searchWords("할 일")[0].text, "할 일"); // two words in writing, one thing to look for
  assert.equal(searchPhrase("고객 관리"), "고객 관리"); // here the second word says what is meant
  assert.equal(searchPhrase("만들기"), "만들기");
  assert.equal(searchPhrase("파일 검색"), "file search");
  assert.equal(searchPhrase("키워드 파일"), "키워드 file"); // not "워드 파일"
  assert.equal(searchPhrase("AI Studio"), "AI Studio"); // product names keep every word
  assert.equal(searchPhrase("Best Buy"), "Best Buy");
});

test("a word of two letters is looked for where a word starts or ends, one letter only where it starts: the index has no shorter piece of it", () => {
  // The same as Postgres does with these patterns.
  const finds = (word: string, text: string) => likePatterns(word).some((p) => new RegExp(`^${p.replace(/[.()/[\]]/g, "\\$&").replaceAll("%", ".*")}$`, "i").test(text));
  for (const text of ["DB tools", "a DB for you", "MongoDB MCP Server", "works with MongoDB.", "duckdb-mcp", "MongoDB", "[DB] Tools", "tools [duckdb]!"]) assert.equal(finds("db", text), true, text);
  for (const text of ["Babylon.js Node Editor", "next.js", "NextJS app"]) assert.equal(finds("js", text), true, text);
  assert.equal(finds("증권", "Kiwoom Securities (키움증권) REST"), true);
  assert.equal(finds("ai", "email and html"), false);
  assert.equal(finds("db", "sandbox"), false);
  assert.ok(likePatterns("깃").every((p) => !p.endsWith("깃"))); // the end of a word gives the index two characters only
  assert.deepEqual(likePatterns("notion"), ["%notion%"]);
  assert.deepEqual(likePatterns("노션툴"), ["%노션툴%"]);
  assert.equal(likePatterns("5%")[0], "5\\%%");
});

test("a broad search starts with the servers picked by hand", () => {
  const playwright = "io.github.microsoft/playwright-mcp";
  for (const q of ["브라우저 자동화", "브라우저", "Browser automation", "browser mcp server", "浏览器自动化"]) assert.equal(firstPicks(q)[0], playwright, q);
  assert.deepEqual(firstPicks("메모 추천"), ["com.notion/mcp", "io.github.MarkusPfundstein/mcp-obsidian"]);
  assert.deepEqual(firstPicks("할 일 관리"), firstPicks("to-do"));
  assert.equal(firstPicks("회의 정리")[0], "ai.fireflies/fireflies");
  assert.deepEqual(firstPicks("홈페이지 만들기"), ["dev.lovable/mcp"]);
  assert.deepEqual(firstPicks("노션"), []);
  assert.deepEqual(firstPicks("브라우저 테스트"), []);
  assert.deepEqual(firstPicks("법령 mcp 연결"), ["kr.go.law/lawmcp"]); // strangers' law servers came before the ministry's own
  assert.deepEqual(firstPicks("자격증"), ["kr.or.hrdkorea/mcp"]);
  // Only servers whose maker's own page was read, for /start, /connectors or lib/vendors.ts.
  const read = new Set([...[...GOALS, ...CONNECTOR_GOALS].flatMap((g) => g.picks.map((p) => p.name)), ...VENDOR_SERVERS.map((s) => s.name)]);
  for (const [asked, names] of FIRST) for (const n of names) assert.ok(read.has(n), `${asked}: ${n}`);
});
