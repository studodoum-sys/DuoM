// Run: pnpm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { canEditServer } from "./permissions.ts";

test("only the namespace owner or an admin can edit a server", () => {
  assert.equal(canEditServer({ githubLogin: "FunplayAI" }, "io.github.funplayai/godot"), true);
  assert.equal(canEditServer({ githubLogin: "funplay" }, "io.github.funplayai/godot"), false, "prefix of another login");
  assert.equal(canEditServer({ githubLogin: "acme" }, "com.acme/tool"), false, "domain namespaces need verification");
  assert.equal(canEditServer({ role: "admin" }, "com.acme/tool"), true);
  assert.equal(canEditServer({ role: "moderator", githubLogin: null }, "io.github.x/y"), false);
  assert.equal(canEditServer(null, "io.github.x/y"), false);
});
