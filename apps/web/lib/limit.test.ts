import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { counting, hit, tooManyPages, tooManySearches } from "./limit.ts";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
const OLD_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1";

test("a person's browser is counted by address, 100 pages an hour", () => {
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(CHROME, "document", "1.1.1.1"), false);
  assert.equal(tooManyPages(CHROME, "document", "1.1.1.1"), true);
  assert.equal(tooManyPages(CHROME, "document", "2.2.2.2"), false);
});

test("a copier that spreads its reading over one network's addresses is still one reader", () => {
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(CHROME, "document", `6.6.6.${i}`), false);
  assert.equal(tooManyPages(CHROME, "document", "6.6.6.200"), true);
  assert.equal(tooManyPages(CHROME, "document", "6.6.7.1"), false);
  assert.equal(tooManyPages(CHROME, "document", "2001:db8:1:2::"), false);
});

test("a copier with a whole provider's network behind it is one reader too, and people who follow a link are not", () => {
  for (let i = 0; i < 60; i++) assert.equal(tooManyPages(CHROME, "document", `7.7.${i}.1`, true), false);
  assert.equal(tooManyPages(CHROME, "document", "7.7.200.1", true), true);
  assert.equal(tooManyPages(CHROME, "document", "7.7.200.1"), false); // came from a page that links here
  assert.equal(tooManyPages(CHROME, "document", "7.8.1.1", true), false);
  for (let i = 0; i < 90; i++) assert.equal(tooManyPages(CHROME, "document", "2001:db8:7:7::", true), false); // an IPv6 home counts by itself
});

test("programs under a browser's name share one count whatever address they use", () => {
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(CHROME, null, `10.0.0.${i}`), false);
  assert.equal(tooManyPages(CHROME, null, "10.0.1.1"), true);
  assert.equal(tooManyPages(CHROME, "document", "10.0.0.1"), false);
  assert.equal(tooManyPages(OLD_SAFARI, null, "10.0.1.2"), false); // Safari before 16.4 sends no Sec-Fetch-Dest
});

test("each named crawler has its own count; search engines and assistants that link have none", () => {
  const some = "Mozilla/5.0 (compatible; SomeBot/1.0; +https://some.test/bot)";
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(some, null, `10.1.0.${i}`), false);
  assert.equal(tooManyPages(some, null, "10.1.1.1"), true);
  assert.equal(tooManyPages("Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)", null, "10.1.1.1"), false);
  for (const ua of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)", "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)", "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)", "Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot"])
    for (let i = 0; i < 150; i++) assert.equal(tooManyPages(ua, null, "10.1.2.1"), false);
});

test("PerplexityBot reads 300 pages an hour whatever address it uses; the reader that opens a page for a person's question has no limit", () => {
  const bot = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)";
  for (let i = 0; i < 300; i++) assert.equal(tooManyPages(bot, null, `10.2.0.${i % 8}`), false);
  assert.equal(tooManyPages(bot, null, "10.2.0.9"), true);
  for (let i = 0; i < 400; i++) assert.equal(tooManyPages("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)", null, "10.2.0.9"), false);
});

test("the five crawlers that read the most get 20 pages an hour each, and link previews of the same companies keep their own count", () => {
  const five = [
    "Mozilla/5.0 (compatible; ElevenlabsCrawler/1.0; +https://elevenlabs.io/docs/bots)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 (compatible; meta-webindexer/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))",
    "Mozilla/5.0 (compatible; Reflectionbot/1.0)",
    "Mozilla/5.0 (compatible; KeenableBot/1.0)",
    "Mozilla/5.0 (compatible; RiverBot/1.0)",
  ];
  for (const ua of five) {
    for (let i = 0; i < 20; i++) assert.equal(tooManyPages(ua, null, `10.4.${i}.1`), false);
    assert.equal(tooManyPages(ua, null, "10.4.200.1"), true);
    assert.equal(tooManyPages(ua.replace("/1.", "/2."), "document", "10.4.201.1"), true); // a new version is the same robot
  }
  for (let i = 0; i < 50; i++) assert.equal(tooManyPages("facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", null, "10.5.0.1"), false);
});

test("a program that changes its name every time is still one address", () => {
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(`bot-${i}`, null, "10.3.0.1"), false);
  assert.equal(tooManyPages("bot-new", null, "10.3.0.1"), true);
});

test("filling the counters does not set anyone else's back to zero", () => {
  for (let i = 0; i < 3; i++) hit("victim", 3);
  for (let i = 0; i < 50_010; i++) { hit(`junk:${i}`, 1); if (i % 1000 === 0) hit("victim", 3); }
  assert.equal(hit("victim", 3), false);
});

test("an address is forgotten when its time is up, not when the server restarts", () => {
  mock.timers.enable({ apis: ["Date"], now: Date.now() + 86_400_000 });
  hit("someone", 5); // a day later: everything counted above is gone
  assert.equal(counting(), 1);
  tooManyPages(CHROME, "document", "5.5.5.5");
  mock.timers.tick(3_600_000);
  hit("another", 5);
  assert.equal(counting(), 1);
  mock.timers.reset();
});

test("searches: 120 a minute for each address", () => {
  for (let i = 0; i < 120; i++) assert.equal(tooManySearches("3.3.3.3"), false);
  assert.equal(tooManySearches("3.3.3.3"), true);
  assert.equal(tooManySearches("4.4.4.4"), false);
});
