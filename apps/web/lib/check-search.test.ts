import test from "node:test";
import assert from "node:assert/strict";
import { catalogQuery, matchesName } from "./check-search.ts";

test("only names reach autocomplete, even while a command is being typed", () => {
  for (const name of ["Playwright", "노션", "Docker", "@playwright/mcp", "io.github.microsoft/playwright-mcp"]) {
    assert.equal(catalogQuery(" " + name + " "), name);
  }
  for (const input of [
    "npx example-package --label duom-review-sample", "uvx demo", "docker run image",
    "claude mcp add demo --env KEY=value", "codex mcp add foo", "node demo.js",
    "https://example.org/mcp?key=sample", "C:\\private\\config.json", "API_KEY=sample npx demo",
    '{"mcpServers":{"demo":', "[mcp_servers.example]", "Bearer private-value", "ghp_test_only",
  ]) {
    assert.equal(catalogQuery(input), "");
    for (let i = 1; i <= input.length; i++) {
      const sent = catalogQuery(input.slice(0, i));
      assert.ok(!sent || /^[\w.-]+$/.test(sent) && !sent.includes("sample") && !sent.includes("test"), sent);
    }
  }
});

test("multiple words narrow the returned names without sending additional arguments", () => {
  assert.equal(catalogQuery("GitHub MCP"), "GitHub");
  assert.equal(catalogQuery("Google Drive"), "Google");
  assert.equal(catalogQuery("customrunner privateargument"), "customrunner");
  const server = { title: "Google Drive", name: "example/drive" };
  assert.equal(matchesName("Google Drive MCP", server), true);
  assert.equal(matchesName("Google Calendar", server), false);
});
