// Two judgements on what makers add (app/submit-actions.ts). Pure.
import { OFFICIAL, vendorOf } from "./vendors.ts";

// A repository that looks like an MCP server, so it is offered first. Lists about MCP ("awesome-mcp-servers") are not one.
export const looksMcp = (r: { name: string; description: string | null; topics?: string[] }) =>
  !/awesome/i.test(r.name) && /(^|[^a-z])mcp([^a-z]|$)|model.context.protocol/i.test([r.name, r.description, ...(r.topics ?? [])].join(" "));

// Names people trust on sight, besides the companies in lib/vendors.ts.
const KNOWN = [
  "DuoM", "Anthropic", "Claude", "Claude Code", "OpenAI", "ChatGPT", "Codex", "Cursor", "Gemini", "GitHub Copilot", "Copilot", "Google Drive", "Google Docs", "Google Sheets", "Google Calendar", "Google Maps",
  "Gmail", "YouTube", "Chrome", "Apple", "Amazon", "Amazon Web Services", "Azure", "Meta", "Facebook", "Instagram", "WhatsApp", "Telegram", "Discord", "Reddit", "LinkedIn", "Twitter", "TikTok", "Spotify", "Netflix",
  "Docker", "Playwright", "Salesforce", "Jira", "Confluence", "Trello", "Datadog", "Snowflake", "Databricks", "Coinbase", "Binance", "MetaMask", "Naver", "Kakao", "KakaoTalk", "Toss", "Coupang", "네이버", "카카오", "카카오톡", "토스", "쿠팡",
];
const FILLER = /(?<![\p{L}\p{N}])(mcp|servers?|the|for|app|api|remote|connector|integration|서버|サーバー|服务器)(?![\p{L}\p{N}])/gu;
const bare = (s: string) => s.normalize("NFKC").toLowerCase().replace(FILLER, " ").replace(/[^\p{L}\p{N}]+/gu, "");
const BRANDS = new Set([...Object.values(OFFICIAL), ...KNOWN].map(bare));

// The name alone says "this is the company's own": a brand with nothing added ("GitHub MCP Server"), the word official, or
// letters from two alphabets that look alike. Those wait for an admin. "Notion Page Exporter" is a normal third-party name.
export function borrowsName(title: string, name: string) {
  if (vendorOf(name)) return false; // the company's own GitHub account
  return BRANDS.has(bare(title)) || /official|공식|公式|官方/i.test(title.normalize("NFKC")) || (/[a-z]/i.test(title) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(title));
}
