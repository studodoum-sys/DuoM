// Keyword auto-classification (plan §7). Registry entries carry no category; admins fix misses via category_source = 'manual'.
// Order matters: the first match wins, so narrow topics come before broad ones.
export const CATEGORIES = [
  { id: "design", label: "Design", re: /\b(figma|canva|design system|sketch|ui kit|penpot|framer)\b/ },
  { id: "database", label: "Databases", re: /\b(postgres\w*|mysql|sqlite|mongo\w*|redis|supabase|neo4j|clickhouse|bigquery|snowflake|database|sql|dynamodb|qdrant|pinecone|vector db)\b/ },
  { id: "browser", label: "Browser & scraping", re: /\b(browser|playwright|puppeteer|selenium|scrap\w*|crawl\w*|web page|webpage|headless)\b/ },
  { id: "dev", label: "Developer tools", re: /\b(github|gitlab|bitbucket|git|jira|linear|pull request|code review|ci\/cd|lint\w*|debug\w*|ide|npm|compiler|codebase|sdk|unity|godot|unreal)\b/ },
  { id: "cloud", label: "Cloud & infra", re: /\b(aws|azure|gcp|google cloud|kubernetes|k8s|docker|terraform|cloudflare|vercel|netlify|deploy\w*|serverless|infra\w*)\b/ },
  { id: "monitoring", label: "Monitoring & logs", re: /\b(logs?|logging|monitor\w*|sentry|datadog|grafana|prometheus|observability|metrics|alerting|incident)\b/ },
  { id: "payments", label: "Payments & commerce", re: /\b(payments?|stripe|paypal|shopify|e-?commerce|checkout|invoice\w*|billing|woocommerce)\b/ },
  { id: "marketing", label: "Marketing & CRM", re: /\b(crm|hubspot|salesforce|marketing|seo|ads|advertis\w*|newsletter|mailchimp|leads?)\b/ },
  { id: "finance", label: "Finance", re: /\b(stocks?|financ\w*|trading|crypto\w*|blockchain|market data|bank\w*|forex|defi|wallet|tax)\b/ },
  { id: "media", label: "Media", re: /\b(image|video|audio|music|speech|voice|youtube|photo\w*|podcast|transcri\w*|tts)\b/ },
  { id: "security", label: "Security", re: /\b(security|vulnerab\w*|pentest\w*|cve|malware|threat|secrets? scan\w*|siem)\b/ },
  { id: "productivity", label: "Productivity", re: /\b(e-?mail|gmail|outlook|slack|calendar|notion|discord|teams|meeting|todo|tasks?|trello|asana|confluence|docs|spreadsheet|sheets)\b/ },
  { id: "memory", label: "Memory & context", re: /\b(memory|memories|context|remember|knowledge graph|long-term)\b/ },
  { id: "search", label: "Search & knowledge", re: /\b(search|wiki\w*|knowledge|documentation|rag|retriev\w*|research|news)\b/ },
  { id: "files", label: "Files & documents", re: /\b(files?|pdf|docx|markdown|filesystem|documents?|excel|csv)\b/ },
  { id: "ai", label: "AI & models", re: /\b(llm|openai|gpt|claude|gemini|anthropic|embedding\w*|prompt\w*|ai model|inference|agents?)\b/ },
  { id: "system", label: "System & automation", re: /\b(shell|terminal|automation|desktop|macos|windows|linux|command line|cli|os|clipboard|home assistant)\b/ },
] as const;

export const CATEGORY_LABEL: Record<string, string> = { ...Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label])), other: "Other" };

export function classify(text: string) {
  const t = text.toLowerCase();
  return CATEGORIES.find((c) => c.re.test(t))?.id ?? "other";
}
