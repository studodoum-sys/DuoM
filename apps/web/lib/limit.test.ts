import assert from "node:assert/strict";
import { test } from "node:test";
import { tooManyPages, tooManySearches } from "./limit.ts";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
const OLD_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1";

test("a person's browser is counted by address, 100 pages an hour", () => {
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(CHROME, "document", "1.1.1.1"), false);
  assert.equal(tooManyPages(CHROME, "document", "1.1.1.1"), true);
  assert.equal(tooManyPages(CHROME, "document", "2.2.2.2"), false);
});

test("programs under a browser's name share one count whatever address they use", () => {
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(CHROME, null, `10.0.0.${i}`), false);
  assert.equal(tooManyPages(CHROME, null, "10.0.1.1"), true);
  assert.equal(tooManyPages(CHROME, "document", "10.0.0.1"), false);
  assert.equal(tooManyPages(OLD_SAFARI, null, "10.0.1.2"), false); // Safari before 16.4 sends no Sec-Fetch-Dest
});

test("each named crawler has its own count; search engines and Claude have none", () => {
  const some = "Mozilla/5.0 (compatible; SomeBot/1.0; +https://some.test/bot)";
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(some, null, `10.1.0.${i}`), false);
  assert.equal(tooManyPages(some, null, "10.1.1.1"), true);
  assert.equal(tooManyPages("Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)", null, "10.1.1.1"), false);
  for (const ua of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)", "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)", "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)", "Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)"])
    for (let i = 0; i < 150; i++) assert.equal(tooManyPages(ua, null, "10.1.2.1"), false);
});

test("searches: 120 a minute for each address", () => {
  for (let i = 0; i < 120; i++) assert.equal(tooManySearches("3.3.3.3"), false);
  assert.equal(tooManySearches("3.3.3.3"), true);
  assert.equal(tooManySearches("4.4.4.4"), false);
});
