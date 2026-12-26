// Topics people search for ("postgres mcp server"), each a page at /topics/<slug>.
// A topic is matched by words in the server's title and the last part of its name, never its description: thousands of
// servers mention GitHub, few are for it. `words` and `not` are regular expressions that PostgreSQL and JavaScript both read.
// A plain string label is a product name, the same in every language.
import type { Locale } from "./i18n/config";

export type Topic = { slug: string; label: string | Record<Locale, string>; words: string; not?: string };

export const TOPICS: Topic[] = [
  { slug: "github", label: "GitHub", words: "github" },
  { slug: "gitlab", label: "GitLab", words: "gitlab" },
  { slug: "jira", label: "Jira", words: "jira|atlassian" },
  { slug: "linear", label: "Linear", words: "linear", not: "linear (programming|algebra|regression)" },
  { slug: "notion", label: "Notion", words: "notion" },
  { slug: "obsidian", label: "Obsidian", words: "obsidian" },
  { slug: "slack", label: "Slack", words: "slack" },
  { slug: "discord", label: "Discord", words: "discord" },
  { slug: "telegram", label: "Telegram", words: "telegram" },
  { slug: "email", label: { en: "Email", ko: "이메일", ja: "メール", zh: "邮件" }, words: "e-?mails?|gmail|imap|outlook" },
  { slug: "calendar", label: { en: "Calendar", ko: "캘린더", ja: "カレンダー", zh: "日历" }, words: "calendars?|caldav", not: "bazi|lunar|economic|earnings|holiday" },
  { slug: "google-workspace", label: "Google Workspace", words: "google[ -]?(workspace|drive|docs|sheets)|gsuite|gdrive" },
  { slug: "browser", label: { en: "Browser automation", ko: "브라우저 자동화", ja: "ブラウザー自動化", zh: "浏览器自动化" }, words: "browsers?|playwright|puppeteer|chrome|devtools|selenium" },
  { slug: "web-search", label: { en: "Web search", ko: "웹 검색", ja: "ウェブ検索", zh: "网页搜索" }, words: "web ?search|search ?engine|brave|tavily|exa|serper|serpapi|searxng|duckduckgo|perplexity|kagi" },
  { slug: "web-scraping", label: { en: "Web scraping", ko: "웹 스크래핑", ja: "ウェブスクレイピング", zh: "网页抓取" }, words: "scrap(e|er|ers|ing)|crawl(er|ers|ing)?|crawl4ai|firecrawl|apify" },
  { slug: "postgresql", label: "PostgreSQL", words: "postgres(ql)?|pg" },
  { slug: "mysql", label: "MySQL", words: "mysql|mariadb" },
  { slug: "supabase", label: "Supabase", words: "supabase" },
  { slug: "docker", label: "Docker", words: "docker" },
  { slug: "kubernetes", label: "Kubernetes", words: "kubernetes|k8s|kubectl" },
  { slug: "aws", label: "AWS", words: "aws|amazon web services" },
  { slug: "azure", label: "Azure", words: "azure" },
  { slug: "cloudflare", label: "Cloudflare", words: "cloudflare" },
  { slug: "figma", label: "Figma", words: "figma" },
  { slug: "stripe", label: "Stripe", words: "stripe" },
  { slug: "shopify", label: "Shopify", words: "shopify" },
  { slug: "hubspot", label: "HubSpot", words: "hubspot" },
  { slug: "youtube", label: "YouTube", words: "youtube" },
  { slug: "excel", label: "Excel", words: "excel|xlsx" },
  { slug: "pdf", label: "PDF", words: "pdfs?" },
  { slug: "memory", label: { en: "Memory", ko: "메모리", ja: "メモリ", zh: "记忆" }, words: "memory|memories", not: "memory (safety|leak|game|card)" },
  { slug: "wordpress", label: "WordPress", words: "wordpress" },
  { slug: "grafana", label: "Grafana", words: "grafana" },
];

export const topicLabel = (t: Topic, lang: Locale) => (typeof t.label === "string" ? t.label : t.label[lang]);

// Whole words only: "pg" must not match "pgp", "aws" must not match "laws".
export const wordPattern = (words: string) => `(^|[^a-z0-9])(${words})([^a-z0-9]|$)`;

// What a server's words are looked for in: its title and the last part of its name.
export const nameText = (name: string, title: string) => `${title} / ${name.replace(/^.*\//, "").replace(/[._-]/g, " ")}`.toLowerCase();

// The same test as topicServers() in lib/catalog.ts, for one server's own page.
export function topicsOf(name: string, title: string): Topic[] {
  const text = nameText(name, title);
  return TOPICS.filter((t) => new RegExp(wordPattern(t.words)).test(text) && !(t.not && new RegExp(t.not).test(text)));
}

// What a topic page shows, from rows already in order: one server per maker, so twelve makers get a place.
export function pickTopic<T extends { ownerName: string | null; name: string; title: string }>(rows: T[], max = 12): T[] {
  const seen = new Set<string>();
  return rows
    .filter((r) => {
      const maker = (r.ownerName ?? r.name).toLowerCase();
      if (seen.has(maker) || /\(moved to /i.test(r.title)) return false;
      seen.add(maker);
      return true;
    })
    .slice(0, max);
}
