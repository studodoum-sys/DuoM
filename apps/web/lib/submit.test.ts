import assert from "node:assert/strict";
import { test } from "node:test";
import { launches } from "./install-config.ts";
import { manifestPaths, packageInfo, packageName, parseKeys, parseRemote, parseRepo, repoOf, toServerJson, validPackage } from "./submit.ts";

test("repository addresses", () => {
  assert.deepEqual(parseRepo("https://github.com/Acme/my.mcp.git"), { owner: "Acme", repo: "my.mcp" });
  assert.deepEqual(parseRepo("github.com/acme/x/tree/main"), { owner: "acme", repo: "x" });
  for (const bad of ["", "acme", "https://evil.com/github.com/a/b", "https://github.com/a", "https://github.com/a/.."]) assert.equal(parseRepo(bad), null, bad);
});

test("package names cannot carry shell text", () => {
  assert.ok(validPackage("npm", "@acme/mcp") && validPackage("pypi", "acme-mcp"));
  for (const bad of ["a b", "a;rm -rf", "a && b", "-", "../x", "$(x)"]) assert.ok(!validPackage("pypi", bad), bad);
  for (const bad of ["a b", "a;rm", "@a/b/c", "git+https://x", "$(x)"]) assert.ok(!validPackage("npm", bad), bad);
});

test("remote addresses are public https with no secret in them", () => {
  assert.ok(parseRemote("https://mcp.acme.dev/mcp"));
  for (const bad of ["http://acme.dev", "https://localhost/mcp", "https://u:p@acme.dev", "https://acme.dev/mcp?key=1", "javascript:alert(1)"]) assert.equal(parseRemote(bad), null, bad);
});

test("key names", () => {
  assert.deepEqual(parseKeys(" A_KEY, B_TOKEN A_KEY"), ["A_KEY", "B_TOKEN"]);
  assert.deepEqual(parseKeys(""), []);
  assert.equal(parseKeys("KEY=secret"), null);
});

test("a package names its repository", () => {
  assert.deepEqual(packageInfo("npm", { version: "1.0.0", repository: { url: "git+https://github.com/Acme/X.git" } }), { version: "1.0.0", repos: ["acme/x"], mcp: false });
  assert.deepEqual(packageInfo("npm", { version: "1.0.0", repository: "github:acme/x" })?.repos, ["acme/x"]);
  assert.ok(packageInfo("pypi", { info: { version: "2", home_page: null, project_urls: { Source: "https://github.com/acme/x" } } })?.repos.includes("acme/x"));
  assert.equal(packageInfo("npm", {}), null);
});

test("only MCP packages are taken", () => {
  const npm = (x: object) => packageInfo("npm", { name: "left-pad", version: "1.0.0", ...x })?.mcp;
  assert.ok(!npm({ keywords: ["string"], dependencies: { react: "19" } }));
  assert.ok(npm({ keywords: ["mcp"] }) && npm({ dependencies: { "@modelcontextprotocol/sdk": "1" } }) && npm({ devDependencies: { fastmcp: "1" } }));
  const py = (x: object) => packageInfo("pypi", { info: { name: "acme", version: "1", ...x } })?.mcp;
  assert.ok(!py({ requires_dist: ["requests>=2"] }) && py({ requires_dist: ["mcp>=1.2"] }) && py({ summary: "Model Context Protocol server" }));
});

test("packages are found in the repository's own files", () => {
  assert.deepEqual(manifestPaths(["packages/cli/package.json", "package.json", "README.md", "examples/a/package.json", "node_modules/x/package.json", "py/pyproject.toml"]), ["package.json", "py/pyproject.toml", "packages/cli/package.json"]);
  assert.deepEqual(packageName("a/package.json", '{"name":"@acme/mcp"}'), { kind: "npm", id: "@acme/mcp" });
  assert.deepEqual(packageName("pyproject.toml", '[build-system]\nrequires = []\n[project]\nversion = "1"\nname = "acme-mcp"\n'), { kind: "pypi", id: "acme-mcp" });
  assert.equal(packageName("package.json", '{"name":"root","private":true}'), null);
  assert.equal(packageName("package.json", "not json"), null);
});

test("a submission installs pinned", () => {
  const base = { owner: "acme", repo: "x", title: "X", description: "d", version: "1.2.3", keys: ["A_KEY"] };
  const [l] = launches(toServerJson({ ...base, kind: "npm", id: "@acme/x" }));
  assert.ok(l.type === "stdio" && l.args.includes("@acme/x@1.2.3") && l.env[0] === "A_KEY");
  const [r] = launches(toServerJson({ ...base, kind: "remote", id: "https://a.dev/sse" }));
  assert.ok(r.type === "sse" && r.headers[0] === "A_KEY");
});

test("repoOf: a repository given away is no longer its first owner's, though its old address still opens", () => {
  const json = (login: string) => ({ name: "x", private: false, description: null, homepage: null, pushed_at: "2026-12-01T00:00:00Z", stargazers_count: 1, owner: { login } });
  assert.equal(repoOf(json("Acme"), "acme")?.name, "x");
  assert.equal(repoOf(json("big-company"), "acme"), null);
  assert.equal(repoOf({ ...json("acme"), private: true }, "acme"), null);
  assert.equal(repoOf({}, "acme"), undefined);
});
