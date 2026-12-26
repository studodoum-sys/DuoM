// Popular servers whose makers never published them to the MCP Registry: added by DuoM from the maker's own GitHub repository.
// Each command, key and package below was read in the maker's docs. lib/sync.ts looks up the newest version every night and
// stops at a package that no longer belongs to the repository. Once the maker publishes to the registry, that entry takes over.
// shortcut: a hand-kept list; grow it from what people search for and do not find.
import type { CATEGORIES } from "./categories.ts";
import type { Arg, KeyVar, ServerJson } from "./install-config.ts";

type Known = {
  repo: string; // owner/name on GitHub, spelled as GitHub does
  title: string;
  category: (typeof CATEGORIES)[number]["id"];
  description: string;
  was?: string; // the repository's old name, still named by the package
  own?: string; // the product's company has its own server: its name in the catalog
  unlinked?: true; // the package names no repository at all; the repository's own manifest and docs name the package
  keys?: KeyVar[];
} & ({ npm: string; run?: string[] } | { pypi: string; from?: string; run?: string[] } | { url: string });

const secret = (name: string, description?: string): KeyVar => ({ name, description, isSecret: true, isRequired: true });
const need = (name: string, description?: string): KeyVar => ({ name, description, isRequired: true });
const maybe = (name: string, description: string): KeyVar => ({ name, description });

export const KNOWN: Known[] = [
  // 3D, games, music, video
  { repo: "ahujasid/mcp-for-blender", category: "design", was: "ahujasid/blender-mcp", own: "org.blender/mcp", title: "MCP for Blender", description: "Lets AI tools build and edit 3D scenes in Blender. Formerly called Blender MCP. Needs its add-on installed in Blender. Not made by the Blender Foundation.", pypi: "mcp-for-blender" },
  { repo: "CoplayDev/unity-mcp", category: "dev", title: "MCP for Unity", description: "Connects AI tools to the Unity Editor: manage assets, control scenes, edit scripts and run tests. Needs its package added to the Unity project.", pypi: "mcpforunityserver", from: "mcp-for-unity", run: ["--transport", "stdio"] },
  { repo: "Coding-Solo/godot-mcp", category: "dev", title: "Godot MCP", description: "Opens the Godot editor, runs a project, reads its debug output and edits scenes for AI tools.", npm: "@coding-solo/godot-mcp", keys: [maybe("GODOT_PATH", "Path to the Godot program, if it is not found by itself")] },
  { repo: "ahujasid/ableton-mcp", category: "media", title: "Ableton MCP", description: "Lets AI tools make music in Ableton Live: tracks, clips, instruments and arrangement. Needs its Remote Script installed in Ableton.", pypi: "ableton-mcp" },
  { repo: "samuelgursky/davinci-resolve-mcp", category: "media", title: "DaVinci Resolve MCP", description: "Controls DaVinci Resolve Studio for AI tools: editing, media pool, color grading, Fusion, Fairlight and rendering. Run its setup command once first.", npm: "davinci-resolve-mcp" },

  // Diagrams and design
  { repo: "excalidraw/excalidraw-mcp", category: "design", title: "Excalidraw", description: "Excalidraw's own server: draws hand-drawn style diagrams inside the chat and opens them in a full-screen editor.", url: "https://mcp.excalidraw.com" },
  { repo: "yctimlin/mcp_excalidraw", category: "design", own: "io.github.excalidraw/excalidraw-mcp", title: "Excalidraw Canvas MCP", description: "A live Excalidraw canvas on your computer that AI tools can draw on, look at and correct, then save as files next to your code.", npm: "mcp-excalidraw-server" },
  { repo: "lgazo/drawio-mcp-server", category: "design", title: "Draw.io MCP Server", description: "Lets AI tools read and draw diagrams in Draw.io (diagrams.net), in the editor it opens in your browser.", npm: "drawio-mcp-server", run: ["--editor"] },
  { repo: "southleft/figma-console-mcp", category: "design", own: "com.figma.mcp/mcp", title: "Figma Console MCP", description: "Reads and writes Figma design systems for AI tools: variables, components, styles, and checks between design and code.", npm: "figma-console-mcp", keys: [secret("FIGMA_ACCESS_TOKEN", "A Figma personal access token"), maybe("ENABLE_MCP_APPS", "true turns on the views shown inside the chat")] },
  { repo: "Jpisnice/shadcn-ui-mcp-server", category: "dev", title: "shadcn/ui MCP Server", description: "Gives AI tools the source, demos and blocks of shadcn/ui components for React, Svelte, Vue and React Native.", npm: "@jpisnice/shadcn-ui-mcp-server", keys: [maybe("GITHUB_PERSONAL_ACCESS_TOKEN", "Raises GitHub's limit from 60 to 5,000 requests an hour")] },

  // Browser, screen, phone
  { repo: "BrowserMCP/mcp", category: "browser", title: "Browser MCP", description: "Lets AI tools use your own Chrome, with the sites you are signed in to. Needs the Browser MCP extension in Chrome.", npm: "@browsermcp/mcp" },
  { repo: "executeautomation/mcp-playwright", category: "browser", own: "io.github.microsoft/playwright-mcp", title: "Playwright MCP Server by ExecuteAutomation", description: "Drives a real browser with Playwright for AI tools: open pages, click, take screenshots and write test code. Not Microsoft's server of a similar name.", npm: "@executeautomation/playwright-mcp-server" },
  { repo: "openclaw/Peekaboo", category: "system", title: "Peekaboo", description: "Takes screenshots and controls apps on a Mac for AI tools: click, type, and read what is in a window. macOS only.", npm: "@steipete/peekaboo", run: ["mcp"] },
  { repo: "getsentry/MobileBuildMCP", category: "dev", title: "MobileBuildMCP", description: "Builds, runs and tests iOS and macOS apps for AI coding tools. Needs a Mac with Xcode.", npm: "mobilebuildmcp", run: ["mcp"] },
  { repo: "joshuayoes/ios-simulator-mcp", category: "dev", title: "iOS Simulator MCP", description: "Lets AI tools look at and control the iOS simulator: tap, swipe, type and take screenshots. Needs a Mac with Xcode.", npm: "ios-simulator-mcp" },

  // Work apps
  { repo: "czlonkowski/n8n-mcp", category: "productivity", title: "n8n-MCP", description: "Lets AI tools build, edit, check and debug n8n workflows, with the documentation of n8n's nodes at hand.", npm: "n8n-mcp", keys: [maybe("N8N_API_URL", "Address of your n8n, needed to change workflows there"), maybe("N8N_API_KEY", "API key of your n8n, needed to change workflows there")] },
  { repo: "sooperset/mcp-atlassian", category: "productivity", own: "com.atlassian/atlassian-mcp-server", title: "MCP Atlassian", description: "Searches, reads and edits Jira issues and Confluence pages for AI tools, on Atlassian Cloud and on your own server. Not made by Atlassian.", unlinked: true, pypi: "mcp-atlassian", keys: [need("JIRA_URL", "https://your-company.atlassian.net"), need("JIRA_USERNAME", "Your Atlassian email"), secret("JIRA_API_TOKEN"), maybe("CONFLUENCE_URL", "https://your-company.atlassian.net/wiki"), maybe("CONFLUENCE_USERNAME", "Your Atlassian email"), maybe("CONFLUENCE_API_TOKEN", "Can be the same token as Jira's")] },
  { repo: "korotovsky/slack-mcp-server", category: "productivity", own: "com.slack/mcp", title: "Slack MCP Server by korotovsky", description: "Reads and searches Slack channels, threads and direct messages for AI tools. Read only unless you change its settings. Not made by Slack.", npm: "slack-mcp-server", run: ["--transport", "stdio"], keys: [secret("SLACK_MCP_XOXP_TOKEN", "A Slack user token (xoxp-…)")] },
  { repo: "nspady/google-calendar-mcp", category: "productivity", title: "Google Calendar MCP", description: "Lists, creates, moves and deletes Google Calendar events for AI tools, across several calendars. Not made by Google.", npm: "@cocal/google-calendar-mcp", keys: [need("GOOGLE_OAUTH_CREDENTIALS", "Path to the OAuth file you download from Google Cloud")] },
  { repo: "xing5/mcp-google-sheets", category: "productivity", title: "Google Sheets MCP", description: "Reads, writes and creates Google Sheets for AI tools. Not made by Google.", pypi: "mcp-google-sheets", keys: [need("SERVICE_ACCOUNT_PATH", "Path to the service account file from Google Cloud")] },
  { repo: "line/line-bot-mcp-server", category: "marketing", title: "LINE Bot MCP Server", description: "LINE's own preview server: sends messages from your LINE Official Account through the LINE Messaging API.", npm: "@line/line-bot-mcp-server", keys: [secret("CHANNEL_ACCESS_TOKEN", "Channel access token of your LINE Official Account"), need("DESTINATION_USER_ID", "The user who gets the messages by default")] },

  // Notes, documents, papers, search
  { repo: "MarkusPfundstein/mcp-obsidian", category: "productivity", title: "MCP Obsidian", description: "Searches, reads and edits the notes of an Obsidian vault for AI tools. Needs the Local REST API plugin in Obsidian.", unlinked: true, pypi: "mcp-obsidian", keys: [secret("OBSIDIAN_API_KEY", "From the Local REST API plugin's settings"), maybe("OBSIDIAN_HOST", "If it is not this computer"), maybe("OBSIDIAN_PORT", "If it is not the plugin's usual one")] },
  { repo: "bitbonsai/mcpvault", category: "productivity", title: "MCPVault", description: "Reads, searches and edits the notes of an Obsidian vault straight from its folder, without a plugin, and touches nothing outside that folder.", npm: "@bitbonsai/mcpvault", run: ["<path to your vault>"] },
  { repo: "jacob-bd/gemini-notebook-mcp-cli", category: "search", title: "NotebookLM MCP", description: "Works with Gemini Notebook (formerly NotebookLM) for AI tools: add sources, ask questions and make audio overviews. Sign in once with its nlm login command. Not made by Google.", pypi: "notebooklm-mcp-cli", from: "notebooklm-mcp" },
  { repo: "zcaceres/markdownify-mcp", category: "files", title: "Markdownify MCP", description: "Turns PDFs, office files, images, audio and web pages into Markdown that AI tools can read.", npm: "mcp-markdownify-server", keys: [maybe("MD_ALLOWED_PATHS", "The folders it may read")] },
  { repo: "openags/paper-search-mcp", category: "search", title: "Paper Search MCP", description: "Searches and downloads academic papers for AI tools from arXiv, PubMed, bioRxiv, Semantic Scholar and other sources.", pypi: "paper-search-mcp" },
  { repo: "nickclyde/duckduckgo-mcp-server", category: "search", title: "DuckDuckGo MCP Server", description: "Web search through DuckDuckGo for AI tools, and reads the pages it finds. No API key.", pypi: "duckduckgo-mcp-server" },
  { repo: "zcaceres/fetch-mcp", category: "search", title: "Fetch MCP", description: "Fetches web pages for AI tools as HTML, plain text, Markdown or JSON, and YouTube transcripts.", npm: "mcp-fetch-server" },

  // Marketing and data
  { repo: "googleanalytics/google-analytics-mcp", category: "marketing", title: "Google Analytics MCP", description: "Google Analytics' own server: asks your Analytics reports, real-time numbers and account settings. Read only.", pypi: "analytics-mcp", keys: [need("GOOGLE_APPLICATION_CREDENTIALS", "Path to your Google credentials file"), need("GOOGLE_CLOUD_PROJECT", "Your Google Cloud project ID")] },
  { repo: "googleads/google-ads-mcp", category: "marketing", title: "Google Ads MCP", description: "Google Ads' own server: lets AI tools query and manage your Google Ads accounts.", pypi: "google-ads-mcp", keys: [need("GOOGLE_APPLICATION_CREDENTIALS", "Path to your Google credentials file"), need("GOOGLE_CLOUD_PROJECT", "Your Google Cloud project ID")] },
  { repo: "AminForou/mcp-gsc", category: "marketing", title: "Google Search Console MCP", description: "Asks your Google Search Console for AI tools: search terms, clicks, indexing, and lists or submits sitemaps. Not made by Google.", pypi: "mcp-search-console", keys: [need("GSC_OAUTH_CLIENT_SECRETS_FILE", "Path to the OAuth file you download from Google Cloud")] },
  { repo: "datalayer/jupyter-mcp-server", category: "dev", title: "Jupyter MCP Server", description: "Reads, edits and runs the cells of a live Jupyter notebook for AI tools. Needs a running Jupyter server.", pypi: "jupyter-mcp-server", keys: [need("JUPYTER_URL", "http://localhost:8888"), secret("JUPYTER_TOKEN", "The token your Jupyter server was started with")] },

  // Databases, cloud, code
  { repo: "crystaldba/postgres-mcp", category: "database", title: "Postgres MCP Pro", description: "Reads PostgreSQL databases and tunes them for AI tools: indexes, query plans and health checks. Set to read only here.", unlinked: true, pypi: "postgres-mcp", run: ["--access-mode=restricted"], keys: [secret("DATABASE_URI", "postgresql://user:password@localhost:5432/dbname")] },
  { repo: "benborla/mcp-server-mysql", category: "database", title: "MCP Server for MySQL", description: "Reads the tables of a MySQL database and runs queries for AI tools. Changing data is off until you turn it on.", npm: "@benborla29/mcp-server-mysql", keys: [need("MYSQL_HOST", "127.0.0.1"), need("MYSQL_PORT", "3306"), need("MYSQL_USER"), secret("MYSQL_PASS"), need("MYSQL_DB", "The database to use")] },
  { repo: "designcomputer/mysql_mcp_server", category: "database", title: "MySQL MCP Server", description: "Lists tables, reads data and runs SQL on a MySQL database for AI tools. Use a database account with only the rights it needs.", pypi: "mysql_mcp_server", keys: [need("MYSQL_HOST", "localhost"), need("MYSQL_PORT", "3306"), need("MYSQL_USER"), secret("MYSQL_PASSWORD"), need("MYSQL_DATABASE", "The database to use")] },
  { repo: "googleapis/gcloud-mcp", category: "cloud", title: "gcloud MCP Server", description: "Google Cloud's own server: lets AI tools run gcloud commands. Needs the gcloud CLI, signed in.", npm: "@google-cloud/gcloud-mcp" },
  { repo: "Flux159/mcp-server-kubernetes", category: "cloud", title: "MCP Server Kubernetes", description: "Looks at and manages a Kubernetes cluster for AI tools: pods, deployments, logs and Helm. Uses the kubeconfig on your computer.", npm: "mcp-server-kubernetes" },
  { repo: "idosal/git-mcp", category: "dev", title: "GitMCP", description: "Gives AI tools the documentation and code of any public GitHub project. Free, nothing to install.", url: "https://gitmcp.io/docs" },
  { repo: "arabold/docs-mcp-server", category: "dev", title: "Grounded Docs MCP Server", description: "Keeps a local index of library documentation that matches the versions you use, so AI tools answer from it.", npm: "@arabold/docs-mcp-server" },
  { repo: "kimsungwhee/apple-docs-mcp", category: "dev", title: "Apple Docs MCP", description: "Searches Apple's developer documentation, sample code and WWDC videos for AI tools. Not made by Apple.", npm: "@kimsungwhee/apple-docs-mcp" },
  { repo: "CodeGraphContext/CodeGraphContext", category: "dev", title: "CodeGraphContext", description: "Turns a code repository into a graph that AI tools can ask: what calls what, and what a change touches.", pypi: "codegraphcontext", run: ["mcp", "start"] },
  { repo: "jamubc/gemini-mcp-tool", category: "ai", title: "Gemini MCP Tool", description: "Lets other AI tools hand large files and whole codebases to the Gemini CLI. Needs the Gemini CLI, signed in.", npm: "gemini-mcp-tool" },
];

export const knownName = (k: Known) => `io.github.${k.repo}`;
// The official server of the same product, for the page of a popular one that somebody else made.
export const officialFor = (name: string): string | undefined => KNOWN.find((k) => knownName(k) === name)?.own;
export const knownPackage = (k: Known) => ("npm" in k ? { type: "npm" as const, id: k.npm } : "pypi" in k ? { type: "pypi" as const, id: k.pypi } : null);

// The package still belongs to the repository it was added for: it names it (or its old name). One that never named a
// repository may not start naming somebody else's.
export const belongs = (k: Known, repos: (string | null)[]) =>
  [k.repo, k.was].some((r) => r && repos.includes(r.toLowerCase())) || (!!k.unlinked && repos.every((r) => r === null));

const fixed = (value: string): Arg => (value.startsWith("<") ? { type: "positional", valueHint: value.slice(1, -1) } : { type: "positional", value });

export function knownJson(k: Known, version: string): ServerJson {
  const p = knownPackage(k);
  const command = "from" in k && k.from ? [k.from] : []; // uvx --from <package> <command>
  return {
    name: knownName(k),
    title: k.title,
    description: k.description,
    version,
    repository: { url: `https://github.com/${k.repo}` },
    ...("url" in k
      ? { remotes: [{ type: "streamable-http", url: k.url }] }
      : p && {
          packages: [
            {
              registryType: p.type,
              identifier: p.id,
              version,
              transport: { type: "stdio" },
              ...(command.length ? { runtimeArguments: [fixed("--from")] } : {}),
              ...(command.length || k.run ? { packageArguments: [...command, ...(k.run ?? [])].map(fixed) } : {}),
              ...(k.keys ? { environmentVariables: k.keys } : {}),
            },
          ],
        }),
  };
}
