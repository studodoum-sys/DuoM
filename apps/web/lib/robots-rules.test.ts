import assert from "node:assert/strict";
import { test } from "node:test";
import { robotsRules } from "./robots-rules.ts";

// As a crawler reads it: its own group if it is named in one, else "*"; the longest matching prefix wins.
const mayRead = (bot: string, path: string) => {
  const names = (r: ReturnType<typeof robotsRules>[number]) => [r.userAgent].flat();
  const mine = robotsRules().filter((r) => names(r).includes(bot));
  const rules = mine.length ? mine : robotsRules().filter((r) => names(r).includes("*"));
  const best = (list: string[]) => Math.max(-1, ...list.filter((p) => path.startsWith(p)).map((p) => p.length));
  return best(rules.flatMap((r) => r.disallow)) <= best(rules.flatMap((r) => r.allow ?? []));
};

test("assistants read the pages about servers, not the form, badge and compare address each server adds", () => {
  for (const bot of ["ClaudeBot", "PerplexityBot", "GPTBot", "meta-webindexer"]) {
    for (const p of ["/", "/ko", "/servers/io.github.a/b", "/ko/servers/io.github.a/b", "/compare", "/ko/compare", "/docs", "/skills"]) assert.ok(mayRead(bot, p), `${bot} ${p}`);
    for (const p of ["/report?item=a", "/ko/report?item=a", "/badge/io.github.a/b", "/compare?package=npm:a&to=1", "/ko/compare?package=npm:a", "/ko/sign-in", "/sign-up?next=/a", "/ja/servers/a/b", "/api/v1/items/a"]) assert.ok(!mayRead(bot, p), `${bot} ${p}`);
  }
});

test("ClaudeBot reads slowly", () => assert.equal(robotsRules().find((r) => r.userAgent === "ClaudeBot")?.crawlDelay, 10));

test("search engines keep the rules they had: they must see the noindex on those pages", () => {
  for (const bot of ["Googlebot", "bingbot", "Yeti", "YandexBot"]) {
    assert.ok(mayRead(bot, "/report?item=a") && mayRead(bot, "/compare?package=npm:a") && mayRead(bot, "/ko/servers/a/b"), bot);
    assert.ok(!mayRead(bot, "/sign-in") && !mayRead(bot, "/zh/servers/a/b"), bot);
  }
});

test("data collectors and SEO tools stay out", () => {
  for (const bot of ["CCBot", "Bytespider", "AhrefsBot"]) assert.ok(!mayRead(bot, "/"), bot);
});
