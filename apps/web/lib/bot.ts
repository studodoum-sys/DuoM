import { headers } from "next/headers";

// Search engine and SEO crawlers. They read every item page in four languages, so pages skip the work done for
// people on a view (translating in the background, refreshing the README from GitHub) when one of them asks.
export const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|yeti|daum|baidu|yandex|petal|ahrefs|semrush|mj12|dotbot|bytespider|gptbot|claudebot|perplexity|headless/i;

export const isBot = async () => BOT.test((await headers()).get("user-agent") ?? "");
