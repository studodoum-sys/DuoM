import { test } from "node:test";
import assert from "node:assert/strict";
import { moderate } from "./moderation.ts";

test("moderation: blocks swearing in Korean and English, spaced or dotted", () => {
  assert.equal(moderate("이거 시 발 왜 안돼"), "word");
  assert.equal(moderate("개.새.끼"), "word");
  assert.equal(moderate("This is f*cking shit"), "word");
  assert.equal(moderate("worst. ASSHOLE dev"), "word");
});

test("moderation: blocks links, lets normal reviews through", () => {
  assert.equal(moderate("better one at https://spam.example"), "link");
  assert.equal(moderate("visit cheap-mcp.xyz now"), "link");
  assert.equal(moderate("설치가 쉬웠고 시발점으로 좋아요"), null);
  assert.equal(moderate("Great class of tools, I'd assess it 5/5"), null);
  assert.equal(moderate("잘 돼요. Cursor에서 바로 인식했어요"), null);
});
