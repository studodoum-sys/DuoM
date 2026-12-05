// Test fixture, not a test: a tiny stdio MCP server with one `echo` tool, started by gateway.test.mjs.
// Named *.test.mjs so it stays out of the npm package.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({ name: "echo", version: "1.0.0" });
server.registerTool("echo", { description: "Echoes text", inputSchema: { text: z.string() } }, async ({ text }) => ({
  content: [{ type: "text", text: `${text} (secret ${process.env.ECHO_SECRET ? "set" : "unset"})` }],
}));
await server.connect(new StdioServerTransport());
