import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));

// npm reads package.json, the MCP Registry reads server.json. npm publish runs this too (prepublishOnly), because a
// published version cannot be changed any more.
test("package.json and both places in server.json name the same package and version", () => {
  const { name, version } = read("../package.json");
  const server = read("../../../server.json");
  assert.equal(server.version, version, "version in server.json");
  assert.deepEqual(server.packages.map((p) => [p.identifier, p.version]), [[name, version]], "packages in server.json");
});
