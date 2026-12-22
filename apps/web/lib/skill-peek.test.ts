import assert from "node:assert/strict";
import { test } from "node:test";
import { peek } from "./skill-peek.ts";

test("peek: plain first lines, wrapped paragraphs joined, code, comments, tables and images left out", () => {
  const md = "\n# Find **Skills**\n\nHelps you [find](https://x.y) and\ninstall `skills`.\n\n<!-- hidden\norder -->\n```bash\nnpx skills\n```\n| a | b |\n|---|---|\n![logo](x.png)\n---\n- one\n  two\n1. three\n> quoted\n";
  assert.deepEqual(peek(md), [
    { kind: "head", text: "Find Skills" },
    { kind: "text", text: "Helps you find and install skills." },
    { kind: "item", text: "one two" },
    { kind: "item", text: "three quoted" },
  ]);
  assert.equal(peek("a\n\nb\n\nc", 2).length, 2);
  assert.deepEqual(peek("```js\nnever closed"), []);
  assert.equal(peek("x".repeat(500))[0].text.length, 220);
});
