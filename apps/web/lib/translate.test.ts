import { test } from "node:test";
import assert from "node:assert/strict";
import { translateDoc, translateTexts } from "./translate.ts";

process.env.TRANSLATE_RETRY_MS = "0";
const reply = (text: string) => async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }));

test("translateTexts accepts only a same-length array of strings", async () => {
  process.env.GEMINI_API_KEY = "test";
  globalThis.fetch = reply('["안녕", "세계"]');
  assert.deepEqual(await translateTexts(["hello", "world"], "ko"), ["안녕", "세계"]);
  globalThis.fetch = reply('["안녕"]');
  assert.equal(await translateTexts(["hello", "world"], "ko"), null);
  globalThis.fetch = reply('[1, "x"]');
  assert.equal(await translateTexts(["hello", "world"], "ko"), null);
  globalThis.fetch = reply("not json");
  assert.equal(await translateTexts(["hello"], "ko"), null);
  assert.equal(await translateTexts(["hello"], "en"), null);
});

test("translateTexts falls back to Groq when Gemini refuses", async () => {
  process.env.GEMINI_API_KEY = "test";
  process.env.GROQ_API_KEY = "test";
  globalThis.fetch = async (url) =>
    String(url).includes("groq")
      ? new Response(JSON.stringify({ choices: [{ message: { content: '{"t": ["안녕"]}' } }] }))
      : new Response("quota", { status: 429 });
  assert.deepEqual(await translateTexts(["hello"], "ko"), ["안녕"]);
  delete process.env.GEMINI_API_KEY;
  assert.deepEqual(await translateTexts(["hello"], "ko"), ["안녕"]);
  process.env.GEMINI_API_KEY = "test";
  globalThis.fetch = async (url) =>
    String(url).includes("groq")
      ? new Response(JSON.stringify({ choices: [{ message: { content: '{"t": ["안녕"]}' } }] }))
      : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '["a", "b"]' }] } }] }));
  assert.deepEqual(await translateTexts(["hello"], "ko"), ["안녕"], "a wrong-length Gemini answer goes to Groq");
  delete process.env.GEMINI_API_KEY;
  globalThis.fetch = async () => new Response("down", { status: 503 });
  await assert.rejects(translateTexts(["hello"], "ko"), /groq responded 503/);
  delete process.env.GROQ_API_KEY;
});

test("translateDoc rejects answers that lose a code fence", async () => {
  process.env.GEMINI_API_KEY = "test";
  const md = "# Title\n\nUse it.\n\n```sh\nnpx tool\n```\n";
  globalThis.fetch = reply("# 제목\n\n사용하세요.\n\n```sh\nnpx tool\n```\n");
  assert.match((await translateDoc(md, "ko")) ?? "", /제목/);
  globalThis.fetch = reply("# 제목\n\n사용하세요. npx tool");
  assert.equal(await translateDoc(md, "ko"), null);
});
