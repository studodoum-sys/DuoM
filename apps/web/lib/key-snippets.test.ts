import { test } from "node:test";
import assert from "node:assert/strict";
import { keySnippets } from "./key-snippets.ts";

test("every snippet carries the real key and the site, never a placeholder", () => {
  const key = "duom_live_" + "a".repeat(32);
  const all = keySnippets("https://duom.example", key);
  assert.deepEqual(all.map((s) => s.id), ["claude-code", "cursor", "vscode", "codex", "cli", "curl"]);
  for (const s of all) {
    assert.ok(s.text.includes(key), s.id);
    assert.ok(!s.text.includes("duom_live_..."), s.id);
    if (s.id !== "cli") assert.ok(s.text.includes("https://duom.example"), s.id);
  }
  // JSON configs must stay valid JSON.
  for (const id of ["cursor", "vscode"]) JSON.parse(all.find((s) => s.id === id)!.text);
  // Codex keeps the key out of its config file.
  assert.ok(all.find((s) => s.id === "codex")!.text.includes("--bearer-token-env-var DUOM_API_KEY"));
});
