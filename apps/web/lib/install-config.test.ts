// Run: pnpm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { bundleFiles, command, configKey, deeplink, forWindows, installOptions, launches, runsIn, snippet, type ServerJson } from "./install-config.ts";

const s: ServerJson = {
  name: "com.githubcard/mcp",
  version: "0.2.0",
  packages: [
    {
      registryType: "npm",
      identifier: "@ghcardhq/ghcard",
      version: "0.2.0",
      transport: { type: "stdio" },
      packageArguments: [{ type: "positional", value: "mcp" }],
      environmentVariables: [{ name: "GHCARD_API_KEY", isSecret: true }, { name: "LOG_LEVEL" }],
    },
    { registryType: "npm", identifier: "local-http", version: "1.0.0", transport: { type: "streamable-http" } },
    { registryType: "oci", identifier: "ghcr.io/x/y", version: "2.1.0", environmentVariables: [{ name: "TOKEN", isRequired: true }] },
  ],
  remotes: [{ type: "streamable-http", url: "https://githubcard.com/mcp", headers: [{ name: "Authorization" }] }],
};

const [npm, docker, remote] = launches(s);

test("skips non-stdio packages, pins versions, leaves out optional env", () => {
  assert.equal(launches(s).length, 3);
  const { vars, ...rest } = npm;
  assert.deepEqual(rest, { label: "npx", type: "stdio", command: "npx", args: ["-y", "@ghcardhq/ghcard@0.2.0", "mcp"], env: ["GHCARD_API_KEY"] });
  // Every value this option reads, optional ones included, for the "What you need" box of this option only.
  assert.deepEqual(vars.map((v) => v.name), ["GHCARD_API_KEY", "LOG_LEVEL"]);
  assert.deepEqual(remote.vars.map((v) => v.name), ["Authorization"]);
  assert.deepEqual(docker.type === "stdio" && docker.args, ["run", "-i", "--rm", "-e", "TOKEN", "ghcr.io/x/y:2.1.0"]);
});

test("commands per client", () => {
  const k = configKey(s);
  assert.equal(k, "githubcard");
  assert.equal(command("claude-code", k, npm), "claude mcp add githubcard -e GHCARD_API_KEY= -- npx -y @ghcardhq/ghcard@0.2.0 mcp");
  assert.equal(command("claude-code", k, remote), "claude mcp add --transport http githubcard https://githubcard.com/mcp --header 'Authorization: '");
  assert.equal(command("grok", k, npm), "grok mcp add githubcard -e GHCARD_API_KEY= -- npx -y @ghcardhq/ghcard@0.2.0 mcp");
  assert.equal(command("codex", k, npm), "codex mcp add githubcard --env GHCARD_API_KEY= -- npx -y @ghcardhq/ghcard@0.2.0 mcp");
  assert.equal(command("codex", k, remote), null, "codex CLI cannot set headers");
  assert.equal(command("cursor", k, npm), null);
});

test("a server called just mcp takes its maker's name", () => {
  const key = (name: string) => configKey({ ...s, name });
  assert.equal(key("com.notion/mcp"), "notion");
  assert.equal(key("com.slack/mcp"), "slack");
  assert.equal(key("com.figma.mcp/mcp"), "figma");
  assert.equal(key("io.github.someone/mcp-server"), "someone");
  assert.equal(key("io.github.microsoft/playwright-mcp"), "playwright-mcp");
});

// The same objects "agy mcp add" 1.5.29 wrote for these two servers (2026-12-26), without its "disabled": false.
test("Antigravity: its own field for an address, and no SSE", () => {
  assert.deepEqual(JSON.parse(snippet("antigravity", "ghcard", npm)), { mcpServers: { ghcard: { command: "npx", args: ["-y", "@ghcardhq/ghcard@0.2.0", "mcp"], env: { GHCARD_API_KEY: "" } } } });
  assert.deepEqual(JSON.parse(snippet("antigravity", "mcp", remote)), { mcpServers: { mcp: { serverUrl: "https://githubcard.com/mcp", headers: { Authorization: "" } } } });
  const [sse] = launches({ name: "a/b", version: "", remotes: [{ type: "sse", url: "https://x.dev/sse" }] });
  assert.deepEqual(["antigravity", "codex", "cursor", "claude-code"].map((c) => runsIn(c, sse)), [false, false, true, true]);
  assert.equal(runsIn("antigravity", remote), true);
});

test("snippets per client", () => {
  assert.deepEqual(JSON.parse(snippet("cursor", "mcp", npm)), {
    mcpServers: { mcp: { command: "npx", args: ["-y", "@ghcardhq/ghcard@0.2.0", "mcp"], env: { GHCARD_API_KEY: "" } } },
  });
  assert.deepEqual(JSON.parse(snippet("vscode", "mcp", remote)), {
    servers: { mcp: { type: "http", url: "https://githubcard.com/mcp", headers: { Authorization: "" } } },
  });
  assert.deepEqual(JSON.parse(snippet("gemini", "mcp", remote)), { mcpServers: { mcp: { httpUrl: "https://githubcard.com/mcp", headers: { Authorization: "" } } } });
  assert.equal(snippet("codex", "mcp", npm), '[mcp_servers.mcp]\ncommand = "npx"\nargs = ["-y","@ghcardhq/ghcard@0.2.0","mcp"]\nenv = { "GHCARD_API_KEY" = "" }');
  assert.equal(snippet("grok", "mcp", remote), '[mcp_servers.mcp]\nurl = "https://githubcard.com/mcp"\nheaders = { "Authorization" = "" }');
});

test("deeplinks carry the server object and no secret values", () => {
  const cur = new URL(deeplink("cursor", "mcp", npm)!);
  assert.equal(cur.protocol, "cursor:");
  assert.deepEqual(JSON.parse(atob(cur.searchParams.get("config")!)), { command: "npx", args: ["-y", "@ghcardhq/ghcard@0.2.0", "mcp"], env: { GHCARD_API_KEY: "" } });
  const lm = new URL(deeplink("lmstudio", "mcp", remote)!);
  assert.equal(lm.host, "add_mcp");
  assert.deepEqual(JSON.parse(atob(lm.searchParams.get("config")!)), { url: "https://githubcard.com/mcp", headers: { Authorization: "" } });
  const vs = deeplink("vscode", "mcp", npm)!;
  assert.ok(vs.startsWith("vscode:mcp/install?"));
  assert.deepEqual(JSON.parse(decodeURIComponent(vs.slice("vscode:mcp/install?".length))), {
    name: "mcp", type: "stdio", command: "npx", args: ["-y", "@ghcardhq/ghcard@0.2.0", "mcp"], env: { GHCARD_API_KEY: "" },
  });
  assert.equal(deeplink("codex", "mcp", npm), null);
});

test("install options bundle every client and the exact command that runs", () => {
  const [o] = installOptions(s);
  assert.equal(o.runs, "npx -y @ghcardhq/ghcard@0.2.0 mcp");
  assert.equal(o.clients.length, 8);
  assert.equal(o.clients.find((c) => c.id === "grok")!.duom, "npx @duom/cli add com.githubcard/mcp --client grok");
});

test("shell-quotes placeholders", () => {
  const [l] = launches({ name: "a/b", version: "1", packages: [{ registryType: "pypi", identifier: "p", version: "1", packageArguments: [{ type: "positional", valueHint: "path dir" }] }] });
  assert.equal(command("claude-code", "b", l), "claude mcp add b -- uvx p==1 '<path dir>'");
});

test("optional named flags are left out, fixed and required ones kept", () => {
  const [l] = launches({
    name: "a/b",
    version: "1",
    packages: [
      {
        registryType: "npm",
        identifier: "p",
        version: "1",
        packageArguments: [
          { type: "named", name: "--readOnly" },
          { type: "named", name: "--transport", default: "stdio" },
          { type: "named", name: "--mode", value: "fast" },
          { type: "named", name: "--db", isRequired: true, valueHint: "url" },
        ],
      },
    ],
  });
  assert.deepEqual(l.type === "stdio" && l.args, ["-y", "p@1", "--mode", "fast", "--db", "<url>"]);
});

test("bundleFiles: only .mcpb release files on GitHub and GitLab, with a real SHA-256", () => {
  const p = (identifier: string, fileSha256?: string, registryType = "mcpb") => ({ registryType, identifier, fileSha256 });
  const at = "https://github.com/a/b/releases/download/v1/";
  const of = (...packages: ReturnType<typeof p>[]) => bundleFiles({ name: "a/b", version: "1", packages });
  assert.deepEqual(of(p(at + "x-darwin.mcpb", "a".repeat(64)), p(at + "x-win.mcpb", "nope")), [
    { url: at + "x-darwin.mcpb", file: "x-darwin.mcpb", sha256: "a".repeat(64) },
    { url: at + "x-win.mcpb", file: "x-win.mcpb", sha256: undefined },
  ]);
  for (const bad of [at + "x.exe", at + "x.zip", "http://github.com/a/x.mcpb", "https://github.com.evil.test/x.mcpb", "https://github.com@evil.test/x.mcpb", "javascript:alert(1)//x.mcpb", at + "x.exe?f=.mcpb"])
    assert.deepEqual(of(p(bad)), [], bad);
  assert.deepEqual(of(p("x.mcpb", undefined, "npm")), []);
});

test("forWindows: PowerShell keeps a quoted --, Claude Code runs npx through cmd /c", () => {
  assert.equal(forWindows("claude mcp add x -e K= -- npx -y pkg@1 mcp", "claude-code"), "claude mcp add x -e K= '--' cmd /c npx -y pkg@1 mcp");
  assert.equal(forWindows("claude mcp add x -- uvx pkg", "claude-code"), "claude mcp add x '--' uvx pkg");
  assert.equal(forWindows("codex mcp add x -- npx -y pkg", "codex"), "codex mcp add x '--' npx -y pkg");
  assert.equal(forWindows("claude mcp add --transport http x https://a", "claude-code"), "claude mcp add --transport http x https://a");
});
