import assert from "node:assert/strict";
import { test } from "node:test";
import { fmt, pickLocale } from "./config.ts";
import { zh } from "./zh.ts";

test("language: saved choice first, then the browser's best supported language, else English", () => {
  assert.equal(pickLocale("ja", "ko-KR,ko;q=0.9"), "ja");
  assert.equal(pickLocale(undefined, "ko-KR,ko;q=0.9,en;q=0.8"), "ko");
  assert.equal(pickLocale(undefined, "fr-FR,fr;q=0.9,zh-CN;q=0.8,en;q=0.5"), "zh");
  assert.equal(pickLocale(undefined, "en;q=0.3,ja;q=0.9"), "ja");
  assert.equal(pickLocale("xx", "de-DE"), "en");
  assert.equal(pickLocale(undefined, null), "en");
});

test("fmt fills placeholders and leaves unknown ones", () => {
  assert.equal(fmt("{n} of {max}", { n: 3, max: 20 }), "3 of 20");
  assert.equal(fmt("Hi {name}", {}), "Hi {name}");
});

test("Chinese text uses Chinese punctuation, not the narrow Latin one", () => {
  assert.deepEqual(JSON.stringify(zh).match(/.{0,8}(?:[一-鿿][,?;:]| ?[一-鿿] ?\([^)]*\)|[,?;:][一-鿿]).{0,8}/g), null);
});
