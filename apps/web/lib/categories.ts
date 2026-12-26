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

// Servers only (skills have their own words in skill-text.ts), narrow topics first.
const MORE: [(typeof CATEGORIES)[number]["id"], RegExp][] = [
  ["design", /\b(blender|3d|cad|openscad|freecad|svg|icons?|fonts?|typography|palettes?|colou?rs?|logos?|mockups?|wireframes?|axure|excalidraw|drawio|diagrams?|ui components?|design tokens?|design|animations?)\b/],
  ["database", /\b(elasticsearch|couchbase|cassandra|mariadb|duckdb|databricks|firestore|databases|influxdb|airtable|data warehouse)\b/],
  ["media", /\b(images|videos|songs?|spotify|lyrics|subtitles?|captions?|gifs?|movies?|films?|anime|midi|ableton|fl studio|cameras?|davinci|premiere|radio|playlists?|tv)\b/],
  ["marketing", /\b(social media|social networks?|linkedin|instagram|tiktok|twitter|facebook|brands?|campaigns?|sales|outreach|b2b|analytics|aso|influencers?|google ads|keyword research|search console)\b/],
  ["productivity", /\b(obsidian|e-?mails|telegram|whatsapp|kakao\w*|messages?|messaging|sms|notifications?|chat|contacts?|schedul\w*|reminders?|notes?|project management|kanban|clickup|basecamp|huly|bookings?|appointments?|forms|surveys?|time tracking|habits?|resumes?|cv|hiring|recruit\w*|jobs?|office|erp|odoo|sap|hr|support tickets?|zendesk|helpdesk)\b/],
  ["payments", /\b(pix|boleto|payouts?|refunds?|receipts?|orders|carts?|storefronts?|shops?|shopping|marketplaces?|amazon|etsy|ebay|coupons?|retail|deals)\b/],
  ["finance", /\b(invest\w*|portfolios?|equit\w*|etfs?|options? chains?|edgar\w*|sec filings?|earnings|currenc\w*|exchange rates?|accounting|loans?|mortgages?|credit|solana|ethereum|bitcoin|usdc|on-?chain|budgets?|expenses?|dividends?|insurance|economic|debts?)\b/],
  ["security", /\b(certificates?|passwords?|encrypt\w*|compliance|gdpr|phishing|sanctions|fraud|privacy|pii|firewall|reverse engineer\w*|ghidra|forensic\w*)\b/],
  ["cloud", /\b(firebase|proxmox|vms?|hosting|dns|domain names?|whois|heroku|digitalocean|backups?|storage|s3|helm|clusters?|devops|networking|vpn|routers?|openstack|hetzner|railway|nginx|ssh|cloud)\b/],
  ["dev", /\b(code|coding|typescript|javascript|python|rust|golang|java|react|next\.?js|node\.?js|vue|swift\w*|xcode\w*|android|ios|app store connect|testflight|babylon\.?js|roslyn|abap|open-?api|swagger|postman|graphql|regex|tests?|testing|refactor\w*|repos?|repositor\w*|webhooks?|packages?|pypi|http requests?|uuid|base64|cron|vscode|jetbrains|feature flags?|changelogs?|renovate|cocos|game engine|roblox|minecraft)\b/],
  ["files", /\b(convert\w*|ocr|xml|yaml|zip|latex|slides?|powerpoint|presentations?|e-?books?|epub|templates?)\b/],
  ["search", /\b(look ?ups?|weather|forecasts?|maps?|geocod\w*|geospatial|gis|government|federal|legal|laws?|courts?|statut\w*|patents?|census|statistics|datasets?|open data|arxiv|papers?|scholar\w*|academic|citations?|dictionary|facts?|compan(?:y|ies)|public data|archives?|flights?|travel|hotels?|real estate|clinical|medical|drugs?|fda)\b/],
  ["system", /\b(iot|smart home|devices?|arduino|raspberry|esp32|robot\w*|3d print\w*|printers?|workflows?|zapier|n8n|automat\w*|usb|time ?zones?)\b/],
  ["ai", /\b(machine learning|neural|chatbots?|reasoning|thinking|fine-?tun\w*|hugging ?face|ollama|translat\w*|ai models?)\b/],
  ["payments", /\bx402\b/], // last: many servers only say that this is how a call is paid
];

// These words turn up in any description ("search, read and edit issues"), so a subject from MORE wins over them.
const WEAK = new Set(["search", "files", "ai", "system"]);

// Who it is for and how it runs, not what it does: "for AI agents", "lets Claude ...", "a Model Context Protocol server", "CLI".
const NOISE = /\b(?:for|to|by|from|lets?|gives?|any|your|with|via|connects?|enables?|helps?)\s+(?:your |any |the |an? )?(?:ai|llm|autonomous|coding|mcp)?[ -]?(?:agents?|assistants?|llms?|models?|claude(?: code| desktop)?|chatgpt|clients?)\b|model context protocol|\b(?:mcp|cli)\b/g;

// A registry server: its own name and title say it best, then its description. The owner half of the name is left out:
// "io.github." put 41,000 of 60,000 servers under "Developer tools" until 2026-12-26.
export function classifyServer(name: string, title: string, description: string): string {
  for (const text of [`${name.slice(name.indexOf("/") + 1).replace(/[-_.]/g, " ")} ${title}`, description]) {
    const t = text.toLowerCase().replace(NOISE, " ");
    const id = classify(t);
    if (id !== "other" && !WEAK.has(id)) return id;
    const more = MORE.find(([, re]) => re.test(t));
    if (more) return more[0];
    if (id !== "other") return id;
  }
  return "other";
}
