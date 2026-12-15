import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { borrowsName, looksMcp } from "./submit-guard.ts";
import { checkRemote, readInit } from "./submit-remote.ts";

test("repositories that look like an MCP server", () => {
  assert.ok(looksMcp({ name: "weather-mcp", description: null }));
  assert.ok(looksMcp({ name: "x", description: "A Model Context Protocol server" }) && looksMcp({ name: "x", description: null, topics: ["mcp"] }));
  assert.ok(!looksMcp({ name: "awesome-mcp-servers", description: "A collection of MCP servers." }) && !looksMcp({ name: "mcpherson", description: null }));
});

test("a company's bare name waits for an admin", () => {
  for (const t of ["GitHub", "GitHub MCP Server", "Ｎotion", "Notion-MCP", "Official Weather", "카카오톡 공식", "Gооgle"]) assert.ok(borrowsName(t, "io.github.someone/x"), t);
  for (const t of ["Notion Page Exporter", "Weather MCP", "GitHub Stars", "Unofficially Weather".replace("Unofficially", "My")]) assert.ok(!borrowsName(t, "io.github.someone/x"), t);
  assert.ok(!borrowsName("GitHub", "io.github.github/github-mcp-server"));
});

const real = globalThis.fetch;
afterEach(() => void (globalThis.fetch = real));
// An address that is an IP needs no DNS. `init`: the answer to initialize; `file`: /.well-known/duom.txt.
const serve = (init: Response, file?: string) =>
  void (globalThis.fetch = async (u) => (String(u).endsWith("duom.txt") ? (file === undefined ? new Response("", { status: 404 }) : new Response(file)) : init));
const answer = (websiteUrl?: string) => JSON.stringify({ jsonrpc: "2.0", id: 1, result: { protocolVersion: "2025-06-18", capabilities: {}, serverInfo: { name: "x", version: "1", websiteUrl } } });
const at = new URL("https://1.1.1.1/mcp");

test("a remote server must be MCP and name the repository itself", async () => {
  serve(new Response(answer("https://github.com/Acme/X")));
  assert.deepEqual(await checkRemote(at, "acme/x"), { mcp: true, owned: true });
  serve(new Response(answer("https://github.com/acme/other")));
  assert.deepEqual(await checkRemote(at, "acme/x"), { mcp: true, owned: false });
  serve(new Response(`event: message\ndata: ${answer()}\n\n`), "https://github.com/acme/x\n");
  assert.deepEqual(await checkRemote(at, "acme/x"), { mcp: true, owned: true });
  serve(new Response("", { status: 401 }), `<a href="https://github.com/acme/x">our page</a>`);
  assert.deepEqual(await checkRemote(at, "acme/x"), { mcp: true, owned: false });
  serve(new Response("<html>hello</html>"), "https://github.com/acme/x");
  assert.deepEqual(await checkRemote(at, "acme/x"), { mcp: false, owned: false });
  assert.equal(await checkRemote(new URL("https://10.0.0.1/mcp"), "acme/x"), undefined);
  assert.equal(readInit("data: nope"), null);
});
