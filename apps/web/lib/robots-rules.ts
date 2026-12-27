// The assistants people ask are let in on purpose, for answers and for training (Google, Claude, ChatGPT, Perplexity, Apple,
// DuckDuckGo, Mistral, You.com): the owner wants them to know DuoM and point people to it. Kept out: crawlers that collect
// pages for data sets and send nobody.
const DATA_BOTS = ["CCBot", "Bytespider", "Amazonbot", "meta-externalagent", "FacebookBot", "cohere-ai", "Diffbot", "Omgilibot", "ImagesiftBot", "Timpibot"];
// SEO tools: crawl every page for their own reports and send no visitors.
const SEO_BOTS = ["AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "PetalBot", "BLEXBot", "DataForSeoBot", "serpstatbot", "SeekportBot", "barkrowler"];
// They obey the noindex on /report and /compare?..., and have to be able to read the page to see it.
const SEARCH = ["Googlebot", "bingbot", "Yeti", "YandexBot"];

const PRIVATE = ["/account", "/admin", "/sign-in", "/sign-up", "/forgot-password"];
const BASE = ["/api/", "/advisory/", "/mcp", ...PRIVATE, "/ja/servers/", "/zh/servers/"];
// Every server page links to a form, a comparison and a badge of its own: about 50,000 addresses each, with nothing to learn.
// On 2026-12-27 they were most of what assistants read here, and the free database's monthly traffic ran out.
const PER_SERVER = ["/report", "/compare?"];
const REST = [...BASE, "/badge/", ...PER_SERVER, ...["/ko", "/ja", "/zh"].flatMap((l) => [...PRIVATE, ...PER_SERVER].map((p) => l + p))];

type Rule = { userAgent: string | string[]; allow?: string; disallow: string[]; crawlDelay?: number };

export const robotsRules = (): Rule[] => [
  { userAgent: "*", allow: "/", disallow: REST },
  { userAgent: SEARCH, allow: "/", disallow: BASE },
  // It sent up to 35,000 requests an hour. One in 10 seconds is still 8,600 pages a day.
  { userAgent: "ClaudeBot", allow: "/", disallow: REST, crawlDelay: 10 },
  // Both cost CPU on every page.
  { userAgent: [...DATA_BOTS, ...SEO_BOTS], disallow: ["/"] },
];
