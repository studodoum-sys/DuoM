import { test } from "node:test";
import assert from "node:assert/strict";
import { langAlternates, localePath, stripLocale } from "./config.ts";

test("language addresses: English plain, others prefixed, and back", () => {
  assert.equal(localePath("/docs", "en"), "/docs");
  assert.equal(localePath("/docs", "ko"), "/ko/docs");
  assert.equal(localePath("/", "ja"), "/ja");
  assert.equal(localePath("/?type=skill", "zh"), "/zh?type=skill");
  assert.equal(stripLocale("/ko/servers/io.github.a/b"), "/servers/io.github.a/b");
  assert.equal(stripLocale("/ko"), "/");
  assert.equal(stripLocale("/kotlin"), "/kotlin"); // only a whole segment is a language
  const a = langAlternates("/docs", "ko");
  assert.equal(a.canonical, "/ko/docs");
  assert.equal(a.languages["x-default"], "/docs");
  assert.equal(a.languages.zh, "/zh/docs");
});
