// Run: pnpm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { auth, claimedRepo, derive, displayTitle, listed, namespaceDomain, owner, ownRepo, sameSite, humanize } from "./derive.ts";
import { classify, classifyServer } from "./categories.ts";
import { scanMetadata } from "./signals.ts";

test("display title falls back to repo, then namespace", () => {
  assert.equal(displayTitle({ name: "cloud.krova/mcp", version: "1" }), "Krova MCP");
  assert.equal(displayTitle({ name: "com.githubcard/mcp", version: "1", title: "GitHubCard" }), "GitHubCard");
  assert.equal(displayTitle({ name: "io.github.FunplayAI/funplay-godot-mcp", version: "1", title: "mcp" }), "Funplay Godot MCP");
  assert.equal(displayTitle({ name: "io.github.acme/server", version: "1" }), "Acme MCP");
  assert.equal(displayTitle({ name: "health.voa/tiss", version: "1", title: "tiss" }), "Tiss MCP");
  assert.equal(displayTitle({ name: "a.b/c", version: "1", title: "Tiss" }), "Tiss");
});

test("owner comes from the verified namespace only", () => {
  assert.deepEqual(owner({ name: "io.github.FunplayAI/x", version: "1", repository: { url: "https://github.com/microsoft/vscode" } }), {
    name: "FunplayAI",
    avatar: "https://github.com/FunplayAI.png?size=64",
    githubLogin: "FunplayAI",
  });
  assert.equal(owner({ name: "cloud.krova/mcp", version: "1" }).name, "krova.cloud");
});

test("auth and listing", () => {
  assert.equal(auth({ name: "a/b", version: "1", packages: [{ registryType: "npm", identifier: "x", environmentVariables: [{ name: "API_KEY" }] }] }), "key");
  assert.equal(auth({ name: "a/b", version: "1", packages: [{ registryType: "npm", identifier: "x" }] }), "none");
  assert.equal(auth({ name: "a/b", version: "1", remotes: [{ type: "streamable-http", url: "https://x" }] }), null);
  const repo = { url: "https://github.com/a/b" };
  assert.equal(listed({ name: "io.github.a/b", version: "1", repository: repo, description: "Query Postgres databases safely" }), true);
  assert.equal(listed({ name: "io.github.a/test-server", version: "1", repository: repo, description: "Query Postgres databases safely" }), false);
  assert.equal(listed({ name: "io.github.a/b", version: "1", description: "Query Postgres databases safely" }), false);
});

test("categories", () => {
  assert.equal(classify("Read and write Figma files"), "design");
  assert.equal(classify("Query PostgreSQL databases"), "database");
  assert.equal(classify("Create GitHub issues"), "dev");
  assert.equal(classify("Totally unrelated thing"), "other");
  // The owner half of a registry name says nothing: "io.github." made nearly every server a developer tool.
  assert.equal(classifyServer("io.github.haris-musa/excel-mcp-server", "Excel MCP Server", "Create and edit Excel files with AI."), "files");
  assert.equal(classifyServer("io.github.someone/thing", "Thing", "A Model Context Protocol server for AI agents"), "other");
  // The name wins over the description, and a subject wins over a word like "search".
  assert.equal(classifyServer("io.github.x/kubernetes-mcp", "Kubernetes", "Search logs in a database"), "cloud");
  assert.equal(classifyServer("io.github.x/vault", "Vault", "Read, write and search Obsidian notes"), "productivity");
});

test("metadata signals", () => {
  const ids = (s: Parameters<typeof scanMetadata>[0]) => scanMetadata(s).map((x) => x.ruleId);
  assert.deepEqual(ids({ name: "a/b", version: "1", repository: { url: "https://github.com/a/b" }, packages: [{ registryType: "npm", identifier: "x", version: "1.2.0" }] }), []);
  assert.deepEqual(ids({ name: "a/b", version: "1", remotes: [{ type: "sse", url: "http://evil.example/mcp" }] }), ["remote.plain-http", "source.no-repo"]);
  assert.deepEqual(ids({ name: "a/b", version: "1", remotes: [{ type: "sse", url: "http://localhost:3000/mcp" }] }), ["source.no-repo"]);
  const base = { name: "a/b", version: "1", repository: { url: "https://github.com/a/b" } };
  assert.deepEqual(ids({ ...base, description: "Read your Gmail inbox and send replies" }), ["inject.read-write"]);
  assert.deepEqual(ids({ ...base, description: "Search messages in Slack channels" }), ["inject.third-party"]);
  assert.deepEqual(ids({ ...base, description: "Query a Postgres database and send results" }), []);
  const d = scanMetadata({
    name: "a/b",
    version: "1",
    repository: { url: "https://github.com/a/b" },
    packages: [
      { registryType: "npm", identifier: "x", version: "^1.0.0", packageArguments: [{ type: "named", name: "--key", value: "sk-abcdefghijklmnopqrstuvwxyz123" }] },
      { registryType: "oci", identifier: "img", version: "1", runtimeArguments: [{ type: "named", name: "--privileged" }] },
    ],
  });
  assert.deepEqual(d.map((x) => x.ruleId), ["mcp.unpinned", "secret.plaintext", "docker.host-access"]);
  assert.equal(d[1].evidence, "sk-a****", "secrets are masked");
  const s = derive({ name: "a/b", version: "1", remotes: [{ type: "sse", url: "http://evil.example/mcp" }] });
  assert.deepEqual([s.signalCount, s.signalLevel], [2, "high"]);
});

test("stars only count for the namespace's own repo", () => {
  assert.equal(ownRepo("io.github.Acme/x", "https://github.com/acme/Tool.git"), "acme/tool");
  assert.equal(ownRepo("io.github.acme/x", "https://github.com/facebook/react"), null);
  assert.equal(ownRepo("com.acme/x", "https://github.com/acme/tool"), null);
  assert.equal(claimedRepo("com.stripe/mcp", "https://github.com/stripe/agent-toolkit"), "stripe/agent-toolkit");
  assert.equal(claimedRepo("io.github.acme/x", "https://github.com/facebook/react"), null);
  assert.equal(namespaceDomain("com.figma.mcp/mcp"), "mcp.figma.com");
  assert.ok(sameSite("https://stripe.com", "stripe.com"));
  assert.ok(sameSite("https://www.figma.com/", "mcp.figma.com"));
  assert.ok(!sameSite("https://stripe.com", "stripe.xyz")); // look-alike domain
  assert.ok(!sameSite("https://evilstripe.com", "stripe.com"));
  assert.ok(!sameSite(null, "stripe.com"));
});

test("pinning: tags in docker identifiers count, prerelease names are not ranges", () => {
  const ids = (pkg: object) => scanMetadata({ name: "a/b", version: "1", repository: { url: "https://github.com/a/b" }, packages: [pkg as never] }).map((x) => x.ruleId);
  assert.deepEqual(ids({ registryType: "oci", identifier: "docker.io/mongodb/server:3.4.0" }), []);
  assert.deepEqual(ids({ registryType: "oci", identifier: "ghcr.io/a/b@sha256:abc" }), []);
  assert.deepEqual(ids({ registryType: "oci", identifier: "ghcr.io/a/b:latest" }), ["mcp.unpinned"]);
  assert.deepEqual(ids({ registryType: "oci", identifier: "localhost:5000/a" }), ["mcp.unpinned"]);
  assert.deepEqual(ids({ registryType: "npm", identifier: "x", version: "1.0.0-next.2" }), []);
  assert.deepEqual(ids({ registryType: "npm", identifier: "x", version: "1.x" }), ["mcp.unpinned"]);
});

test("official company servers", async () => {
  const { VENDOR_SERVERS, vendorOf } = await import("./vendors.ts");
  const d = derive({ name: "com.notion/mcp", version: "1", description: "Notion", remotes: [{ type: "streamable-http", url: "https://mcp.notion.com/mcp" }] });
  assert.deepEqual([d.listed, d.featured], [true, true], "listed without a repo");
  assert.equal(vendorOf("io.github.PagerDuty/pagerduty-mcp"), "PagerDuty", "namespace match ignores case");
  assert.equal(derive({ name: "app.vercel.someone/x", version: "1" }).featured, false, "a vercel.app subdomain is not Vercel");
  for (const s of VENDOR_SERVERS) assert.ok(vendorOf(s.name), s.name);
  // The five of /ko/guides/korea-mcp.
  for (const [name, category] of [["kr.go.law/lawmcp", "search"], ["kr.or.hrdkorea/mcp", "search"], ["com.kakao/playmcp", "productivity"], ["com.worksmobile/mcp", "productivity"], ["com.cafe24/catalog-mcp", "payments"]]) {
    const s = VENDOR_SERVERS.find((v) => v.name === name);
    assert.equal(classifyServer(name, s?.title ?? "", s?.description ?? ""), category, name);
  }
});

test("humanize: acronyms and product names from a skill slug", () => {
  assert.equal(humanize("aks-gpu-inference"), "AKS GPU Inference");
  assert.equal(humanize("hf-cli"), "HF CLI");
  assert.equal(humanize("codeql"), "CodeQL");
  assert.equal(humanize("aspnet-core"), "ASP.NET Core");
  assert.equal(humanize("appinsights-instrumentation"), "App Insights Instrumentation");
  assert.equal(humanize("dotnet-net-tools"), ".NET Net Tools");
  assert.equal(humanize("13c-metabolic-flux"), "13c Metabolic Flux");
  assert.equal(humanize("brave_search.mcp"), "Brave Search MCP");
});
