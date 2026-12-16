import assert from "node:assert/strict";
import { test } from "node:test";
import { tooManyPages } from "./limit.ts";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
const OLD_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1";

test("a person's browser is counted by address, 100 pages an hour", () => {
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(CHROME, "document", "1.1.1.1"), false);
  assert.equal(tooManyPages(CHROME, "document", "1.1.1.1"), true);
  assert.equal(tooManyPages(CHROME, "document", "2.2.2.2"), false);
});

test("programs share one count whatever address they use, and do not use up anyone else's", () => {
  for (let i = 0; i < 100; i++) assert.equal(tooManyPages(i % 2 ? CHROME : "python-requests/2.32", null, `10.0.0.${i}`), false);
  assert.equal(tooManyPages(CHROME, null, "10.0.1.1"), true);
  assert.equal(tooManyPages(CHROME, "document", "10.0.0.1"), false);
  assert.equal(tooManyPages(OLD_SAFARI, null, "10.0.1.2"), false); // Safari before 16.4 sends no Sec-Fetch-Dest
  assert.equal(tooManyPages("Mozilla/5.0 (compatible; Google-InspectionTool/1.0;) Chrome/158.0.0.0", null, "10.0.1.3"), false);
});
