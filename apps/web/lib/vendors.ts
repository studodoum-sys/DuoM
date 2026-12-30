// Servers made by the company behind the product: listed even without a public repo, shown first and marked "Official".
// shortcut: a hand-kept list, checked against each company's own docs; grow it from reports, or let makers claim it once maker accounts open.
import type { ServerJson } from "./install-config.ts";

// Registry namespace (the part before "/") → company. Domain namespaces are DNS-verified by the registry and
// io.github.* ones by GitHub sign-in, so only the company can publish under these.
export const OFFICIAL: Record<string, string> = {
  "io.github.github": "GitHub",
  "io.github.getsentry": "Sentry",
  "com.vercel": "Vercel",
  "com.notion": "Notion",
  "app.linear": "Linear",
  "com.atlassian": "Atlassian",
  "com.supabase": "Supabase",
  "com.cloudflare.mcp": "Cloudflare",
  "com.stripe": "Stripe",
  "com.paypal.mcp": "PayPal",
  "io.github.paypal": "PayPal",
  "com.zapier": "Zapier",
  "io.github.microsoft": "Microsoft",
  "com.microsoft": "Microsoft",
  "io.github.azure": "Microsoft Azure",
  "io.github.mongodb-js": "MongoDB",
  "com.neon": "Neon",
  "io.prisma": "Prisma",
  "com.postman": "Postman",
  "com.gitlab": "GitLab",
  "com.airtable": "Airtable",
  "com.monday": "monday.com",
  "com.resend": "Resend",
  "io.github.grafana": "Grafana",
  "io.github.pagerduty": "PagerDuty",
  "io.github.firebase": "Firebase",
  "com.heygen": "HeyGen",
  "io.elevenlabs": "ElevenLabs",
  "com.runwayml": "Runway",
  "ai.perplexity": "Perplexity",
  "io.github.perplexityai": "Perplexity",
  "ai.exa": "Exa",
  "io.github.tavily-ai": "Tavily",
  "io.github.brave": "Brave",
  "com.apify": "Apify",
  "io.github.browserbase": "Browserbase",
  "com.wix": "Wix",
  "com.webflow": "Webflow",
  "io.github.zoom": "Zoom",
  "co.huggingface": "Hugging Face",
  "com.figma.mcp": "Figma",
  "com.canva.mcp": "Canva",
  "io.github.googleapis": "Google",
  "io.github.googleanalytics": "Google",
  "io.github.googleads": "Google",
  "io.github.line": "LINE",
  "io.github.excalidraw": "Excalidraw",
  "io.github.aws": "AWS",
  "io.github.awslabs": "AWS",
  // Not in the MCP Registry: added by DuoM below.
  "com.slack": "Slack",
  "com.asana": "Asana",
  "com.hubspot": "HubSpot",
  "com.shopify": "Shopify",
  "ai.higgsfield": "Higgsfield",
  "com.box": "Box",
  "com.dropbox": "Dropbox",
  "com.clickup": "ClickUp",
  "com.plaid": "Plaid",
  "com.roblox": "Roblox",
  "org.blender": "Blender",
  "kr.go.law": "Korea Ministry of Government Legislation",
  "kr.or.hrdkorea": "HRD Korea",
  "com.kakao": "Kakao",
  "com.worksmobile": "NAVER WORKS",
  "com.cafe24": "Cafe24",
};

export const vendorOf = (name: string) => OFFICIAL[name.split("/")[0].toLowerCase()];

// Official servers the MCP Registry does not have, written from each company's docs (websiteUrl). If the company
// later publishes the same name to the registry, the registry entry replaces this one.
const remote = (name: string, title: string, description: string, url: string, docs: string): ServerJson => ({
  name,
  title,
  description,
  version: "remote",
  websiteUrl: docs,
  remotes: [{ type: "streamable-http", url }],
});

export const VENDOR_SERVERS: ServerJson[] = [
  remote("com.slack/mcp", "Slack", "Slack's official MCP server: search and read messages, channels and users, and send messages, with Slack sign-in.", "https://mcp.slack.com/mcp", "https://docs.slack.dev/ai/slack-mcp-server/"),
  remote("com.asana/mcp", "Asana", "Asana's official MCP server: read and update tasks, projects and goals in your workspace, with Asana sign-in.", "https://mcp.asana.com/v2/mcp", "https://developers.asana.com/docs/using-asanas-mcp-server"),
  remote("com.hubspot/mcp", "HubSpot", "HubSpot's official remote MCP server: work with CRM contacts, companies and deals, within your HubSpot permissions.", "https://mcp.hubspot.com", "https://developers.hubspot.com/docs/build-with-ai/remote-mcp-server"),
  remote("ai.higgsfield/mcp", "Higgsfield", "Higgsfield's official MCP server: generate AI images and videos with your Higgsfield account and credits.", "https://mcp.higgsfield.ai/mcp", "https://higgsfield.ai/mcp"),
  remote("com.box/mcp", "Box", "Box's official hosted MCP server: search, read and work with files in Box, with Box sign-in.", "https://mcp.box.com", "https://developer.box.com/guides/box-mcp/remote/"),
  remote("com.dropbox/mcp", "Dropbox", "Dropbox's official remote MCP server (beta): find, read and organize files in Dropbox, with Dropbox sign-in.", "https://mcp.dropbox.com/mcp", "https://help.dropbox.com/integrations/connect-dropbox-mcp-server"),
  remote("com.clickup/mcp", "ClickUp", "ClickUp's official MCP server (public beta): read and manage tasks, docs and lists in your workspace, with ClickUp sign-in.", "https://mcp.clickup.com/mcp", "https://developer.clickup.com/docs/connect-an-ai-assistant-to-clickups-mcp-server"),
  remote("com.plaid/dashboard-mcp", "Plaid Dashboard", "Plaid's official Dashboard MCP server: diagnostics and analytics for your Plaid integration. Needs Production access.", "https://api.dashboard.plaid.com/mcp/", "https://plaid.com/docs/resources/mcp/"),
  {
    name: "com.shopify/dev-mcp",
    title: "Shopify Dev MCP",
    description: "Shopify's official dev MCP server: search shopify.dev docs and the Admin GraphQL schema while you build Shopify apps.",
    version: "1.19.3",
    websiteUrl: "https://shopify.dev/docs/apps/build/devmcp",
    repository: { url: "https://github.com/Shopify/dev-mcp"},
    packages: [{ registryType: "npm", identifier: "@shopify/dev-mcp", version: "1.19.3", transport: { type: "stdio" } }],
  },
  // Korean services, each called once on 2026-12-30 (app/[lang]/guides/korea.tsx).
  {
    ...remote("kr.go.law/lawmcp", "Korean Law", "The official MCP server of Korea's Ministry of Government Legislation (법제처): search Korean laws, court decisions and local ordinances, and check citations. No sign-in.", "https://www.law.go.kr/lawmcp", "https://open.law.go.kr/LSO/mcp/mcpConnectGuide.do"),
    icons: [{ src: "https://www.moleg.go.kr/image/favicon.ico" }], // the ministry's own site; law.go.kr has none
  },
  remote("kr.or.hrdkorea/mcp", "HRD Korea Q-Net", "The official MCP server of HRD Korea (한국산업인력공단): look up Korea's national qualification exams (dates, fees, pass rates, venues) and openings abroad. No sign-in.", "https://openapi.hrdkorea.or.kr/mcp", "https://openapi.hrdkorea.or.kr/mcp.html"),
  remote("com.kakao/playmcp", "Kakao PlayMCP", "Kakao's official MCP server: use the tools you picked on PlayMCP, such as messages to your own KakaoTalk chat and your Talk Calendar, with Kakao sign-in. Some of its tools come from other makers.", "https://playmcp.kakao.com/mcp", "https://playmcp.kakao.com"),
  remote("com.worksmobile/mcp", "NAVER WORKS", "The official MCP server of NAVER WORKS: find and use your company's mail, calendar, drive and tasks, with NAVER WORKS sign-in. An administrator has to turn it on first.", "https://mcp.worksmobile.com/mcp", "https://naver.worksmobile.com/blog/works-mcp/"),
  remote("com.cafe24/catalog-mcp", "Cafe24 Catalog", "Cafe24's official MCP server: search the products of all shops built with Cafe24. It does not manage your own shop's inventory or orders. No sign-in.", "https://mcp-catalog.cafe24.com/api/mcp", "https://developers.cafe24.com/app/front/mcpserver"),
  {
    // From Blender's own releases page (projects.blender.org/lab/blender_mcp); people often take "MCP for Blender" for it.
    // shortcut: no lookup of new releases, the last was in September 2026; ask their releases API here when they get frequent.
    name: "org.blender/mcp",
    title: "Blender MCP",
    description: "Blender's official MCP server: lets AI look at your scene, read Blender's documentation and run Python in it. Needs Blender 5.1 or newer with its MCP add-on.",
    version: "1.0.3",
    websiteUrl: "https://www.blender.org/lab/mcp-server/",
    repository: { url: "https://projects.blender.org/lab/blender_mcp" },
    icons: [{ src: "https://github.com/blender.png?size=128" }], // Blender's verified GitHub account; its own sites refuse programs
    packages: [{ registryType: "mcpb", identifier: "https://projects.blender.org/lab/blender_mcp/releases/download/v1.0.3/blender-1.0.3.mcpb", version: "1.0.3", fileSha256: "d6fe04dd17767f7c7fb452142f1f0e6787db575db49f3976a166142683b5b97e", transport: { type: "stdio" } }],
  },
  {
    // Built into Roblox Studio: turned on inside Studio, so there is no package or URL to install.
    name: "com.roblox/studio-mcp",
    title: "Roblox Studio",
    description: "The MCP server built into Roblox Studio: lets an agent read and change your open places. Turn it on in Studio's Assistant under Manage MCP Servers.",
    version: "built-in",
    websiteUrl: "https://create.roblox.com/docs/studio/mcp",
  },
];
