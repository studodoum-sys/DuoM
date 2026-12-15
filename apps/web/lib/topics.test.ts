import assert from "node:assert/strict";
import { test } from "node:test";
import { pickTopic, TOPICS, topicsOf } from "./topics.ts";

const slugs = (name: string, title: string) => topicsOf(name, title).map((t) => t.slug);

test("a server's topics come from its title and the last part of its name, as whole words", () => {
  assert.deepEqual(slugs("io.github.github/github-mcp-server", "GitHub"), ["github"]);
  assert.deepEqual(slugs("io.github.someone/weather", "Weather"), []); // "github" in the maker's part does not count
  assert.deepEqual(slugs("com.example/pgp-tools", "PGP tools"), []);
  assert.deepEqual(slugs("com.example/linear-programming", "Linear Programming"), []);
  assert.deepEqual(slugs("com.example/google-drive-mcp", "Drive"), ["google-workspace"]);
});

test("slugs are unique and URL-safe", () => {
  assert.equal(new Set(TOPICS.map((t) => t.slug)).size, TOPICS.length);
  for (const t of TOPICS) assert.match(t.slug, /^[a-z0-9-]+$/);
});

test("one server per maker, moved entries left out, order kept", () => {
  const rows = [
    { name: "a/1", ownerName: "A", title: "One" },
    { name: "a/2", ownerName: "a", title: "Two" },
    { name: "b/1", ownerName: "B", title: "Old (moved to c/1)" },
    { name: "c/1", ownerName: null, title: "Three" },
  ];
  assert.deepEqual(pickTopic(rows).map((r) => r.name), ["a/1", "c/1"]);
  assert.equal(pickTopic(rows, 1).length, 1);
});
