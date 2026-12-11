import { test } from "node:test";
import assert from "node:assert/strict";
import { SAFE_NAME } from "./bundle.ts";

test("bundle names that are safe in a shell command", () => {
  for (const ok of ["io.github.github/github-mcp-server", "skill/anthropics/skills/pdf", "rule/nextjs", "stack/nextjs-supabase", "com.example/a_b@x"]) assert.ok(SAFE_NAME.test(ok), ok);
  for (const bad of ["", "a b", "a;rm -rf ~", "$(x)", "a`b`", "a|b", "a&b", "a\nb", "x".repeat(301)]) assert.ok(!SAFE_NAME.test(bad), bad);
});
