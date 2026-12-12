// Ready-to-paste setups for a freshly created API key, one per place people use it. Pure, so it is tested.
export type Snippet = { id: string; label: string; file?: string; text: string };

export function keySnippets(site: string, key: string): Snippet[] {
  const mcp = `${site}/mcp`;
  return [
    { id: "claude-code", label: "Claude Code", text: `claude mcp add --transport http duom ${mcp} --header "Authorization: Bearer ${key}"` },
    {
      id: "cursor",
      label: "Cursor",
      file: "~/.cursor/mcp.json",
      text: JSON.stringify({ mcpServers: { duom: { url: mcp, headers: { Authorization: `Bearer ${key}` } } } }, null, 2),
    },
    {
      id: "vscode",
      label: "VS Code",
      file: "mcp.json (Command Palette → MCP: Open User Configuration)",
      text: JSON.stringify({ servers: { duom: { type: "http", url: mcp, headers: { Authorization: `Bearer ${key}` } } } }, null, 2),
    },
    // Codex reads the key from an environment variable rather than the file, so the key never sits in config.toml.
    {
      id: "codex",
      label: "Codex",
      file: "~/.codex/config.toml, plus DUOM_API_KEY in your environment",
      text: `codex mcp add duom --url ${mcp} --bearer-token-env-var DUOM_API_KEY\n\n# macOS / Linux (add to ~/.zshrc or ~/.bashrc)\nexport DUOM_API_KEY=${key}\n# Windows\nsetx DUOM_API_KEY ${key}`,
    },
    {
      id: "cli",
      label: "DuoM CLI",
      text: `# macOS / Linux\nexport DUOM_API_KEY=${key}\n# Windows\nsetx DUOM_API_KEY ${key}\n\nnpx @duom/cli@1.4 add rule/nextjs --client claude-code`,
    },
    { id: "curl", label: "REST (curl)", text: `curl -H "Authorization: Bearer ${key}" "${site}/api/v1/items?q=postgres"` },
  ];
}
