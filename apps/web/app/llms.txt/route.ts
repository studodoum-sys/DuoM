import { ACTION, CLAUDE_PLUGIN_URL, SITE } from "@/lib/site";

// llms.txt (llmstxt.org): a short map of the site for LLMs and agents.
const body = `# DuoM

> Catalog of MCP servers, agent skills (SKILL.md), rule templates and ready-made stacks for coding agents such as Claude Code, Cursor and Codex. Every item shows risk signals before install (secrets it needs, remote-only code, hidden instructions or dangerous commands in skills) and installs with one command. Signals are things to read, not a safety guarantee.

## Use it from an agent

- [Connect DuoM](${SITE}/connect): one step per tool, no key. In Claude Code: \`claude mcp add --scope user --transport http duom ${SITE}/mcp\`.
- [Remote MCP server](${SITE}/mcp): Streamable HTTP, read-only. Tools: search_catalog, get_item, get_install_plan, check_servers.
- Plugin for Claude ([plugin directory](${CLAUDE_PLUGIN_URL}), or \`claude plugin marketplace add studodoum-sys/DuoM\`, then \`claude plugin install duom@duom\`) and Codex (\`codex plugin marketplace add studodoum-sys/DuoM\`, then \`codex plugin add duom@duom\`): the remote server plus skills that check a project's MCP servers and compare new ones.
- Local MCP gateway: \`npx -y --prefer-online @duom/cli@1.4 mcp\`. Lets an agent search, install items, and start a catalog server and call its tools after the user approves it.
- [What to install first](${SITE}/start): a few MCP servers per goal (code, websites, notes, design, 3D, games, music and video, automation) for people new to MCP, with what each one needs and its risk signals.
- [Which skill to add first](${SITE}/skills): agent skills per goal (design, writing, social media and search, planning and learning, code, pictures), how to add one to the Claude app or a coding tool, and their risk signals.
- [Which Claude connector to add first](${SITE}/connectors): connectors per goal (drawing, design, notes, to-dos, meetings, automation) for the Claude app, how to add one, and their risk signals. Every server page also has the steps for the Claude app.
- [DuoM checked](${SITE}/checked) ([Markdown](${SITE}/checked.md)): per category, popular MCP servers with no risk signals, package code read, and an up-to-date registry version.
- [Config checker](${SITE}/check): a person pastes an MCP config and sees each server's risk signals and known vulnerabilities. No sign-in.
- [Servers to update this week](${SITE}/fixed): MCP servers whose maker published a security problem in the last 7 and 30 days, the version to change to, and the maker's own advisory. Many of these are not on OSV yet.
- [Hacked servers](${SITE}/malware): MCP packages with a version reported as malware on OSV, the exact versions, and how to check a computer.
- [Compare versions](${SITE}/compare): what changed in the code between two versions of an npm or PyPI package (new addresses, programs, files, settings, tools and tool descriptions, publisher), with file and line. Also \`npx @duom/cli diff <package>@<version>\`.
- [Servers by topic](${SITE}/topics): MCP servers for GitHub, PostgreSQL, Slack, browsers and more, official ones first, with risk signals.
- [DuoM Check](https://github.com/marketplace/actions/duom-check): GitHub Action that checks MCP config files in pull requests, \`uses: ${ACTION}\`.
- [CLI on npm](https://www.npmjs.com/package/@duom/cli): \`npx @duom/cli add <name> --client <claude-code|cursor|codex|antigravity|gemini|vscode|lmstudio|grok>\`, \`npx @duom/cli audit\` (checks the servers already set up), \`npx @duom/cli fix\` (changes pinned versions with known vulnerabilities after one question), \`npx @duom/cli undo\`.

## REST API

- ${SITE}/api/v1/items?q=<words>&type=<mcp|skill|stack|rule|all>: search, ranked by popularity
- ${SITE}/api/v1/items/<name>: one item with its risk signals
- ${SITE}/api/v1/install/<name>?client=<client>: install plan
- ${SITE}/api/v1/changes?package=<npm:name|pypi:name>&from=<version>&to=<version>: what changed in the code between two versions

An API key (DUOM_API_KEY, Authorization: Bearer) is optional and only raises rate limits.

## Docs

- [Guide](${SITE}/docs): installing, risk signals, popularity score, API and MCP
- [For makers](${SITE}/makers): how items get listed
- [Source code](https://github.com/studodoum-sys/DuoM) (AGPL-3.0)
`;

export function GET() {
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
