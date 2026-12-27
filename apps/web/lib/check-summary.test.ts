import assert from "node:assert/strict";
import { test } from "node:test";
import { summary, tally, type Row } from "./check-summary.ts";
import { ko } from "./i18n/ko.ts";

const row = (checked: Row["checked"], severity?: Row["signals"][number]["severity"], message = "x"): Row => ({ checked, signals: severity ? [{ severity, message }] : [] });
const said = (rows: Row[], malware = false) => {
  const s = summary(rows, ko, malware);
  return [s.title, s.rest];
};

test("only servers that were checked count as having no high risk signal, and the rest is said below", () => {
  assert.deepEqual(said([row("full"), row("full", "low")]), ["확인한 서버 2개에 높은 위험 신호가 없어요", ""]);
  assert.deepEqual(said([row("full"), row("full"), row("full"), row("part"), row("none")]), ["확인한 서버 3개에 높은 위험 신호가 없어요", "1개는 일부만 확인했고, 1개는 확인하지 못했어요."]);
  assert.deepEqual(said([row("full"), row("part"), row("part")]), ["확인한 서버 1개에 높은 위험 신호가 없어요", "2개는 일부만 확인했어요."]);
  assert.deepEqual(said([row("full"), row("none")]), ["확인한 서버 1개에 높은 위험 신호가 없어요", "1개는 확인하지 못했어요."]);
});

test("with nothing fully checked, the title says so and never that there is no high risk", () => {
  assert.deepEqual(said([row("none", "info")]), ["서버 1개를 확인하지 못했어요", ""]);
  assert.deepEqual(said([row("part")]), ["서버 1개를 일부만 확인했어요", ""]);
  assert.deepEqual(said([row("part"), row("none"), row("none")]), ["서버 1개를 일부만 확인했어요", "2개는 확인하지 못했어요."]);
});

test("a high signal comes first, then a caution, however much was checked", () => {
  assert.deepEqual(said([row("full", "medium"), row("part", "high"), row("none")]), ["서버 3개 중 1개에 높은 위험 신호가 있어요", "1개는 일부만 확인했고, 1개는 확인하지 못했어요."]);
  assert.deepEqual(said([row("none", "medium"), row("none")]), ["서버 2개 중 1개에 주의 신호가 있어요", "2개는 확인하지 못했어요."]);
  assert.deepEqual(said([row("none", "medium")]), ["서버 1개 중 1개에 주의 신호가 있어요", ""], "the only row says it itself");
});

test("the numbers over a report add up to every signal shown, and notes are there only when there are some", () => {
  // A new severity has to be added here (type check), and then fails here until it is counted.
  const one = { high: { severity: "high" }, medium: { severity: "medium" }, low: { severity: "low" }, info: { severity: "info" } } satisfies { [S in Row["signals"][number]["severity"]]: { severity: S } };
  const signals = [...Object.values(one), one.low];
  assert.equal(tally(signals).reduce((sum, [, n]) => sum + n, 0), signals.length);
  assert.deepEqual(tally([one.info]), [["high", 0], ["medium", 0], ["low", 0], ["info", 1]]);
  assert.deepEqual(tally([one.low]), [["high", 0], ["medium", 0], ["low", 1]]);
});

test("a shared result counts only what was checked, and there is none when nothing was", () => {
  const share = (rows: Row[], malware = false) => summary(rows, ko, malware).share;
  assert.match(share([row("full"), row("part"), row("none")]) ?? "", /서버 1개를 검사했더니 높은 위험 신호는 없었어요/);
  assert.match(share([row("full"), row("part", "high"), row("none")]) ?? "", /서버 2개를 검사했더니 1개에 높은 위험 신호가/);
  assert.equal(share([row("part"), row("none", "medium")]), null);
  assert.equal(share([row("none")], true), null);
});

test("/malware: a version that was asked about counts, listed or not; one that was not does not", () => {
  const asked: Row = { ...row("part"), basis: { version: "1.0.0" } };
  assert.deepEqual(said([row("full"), asked, row("part"), row("none")], true), ["확인한 서버 2개에서 악성 코드로 신고된 버전을 찾지 못했어요", "2개는 확인하지 못했어요."]);
  assert.deepEqual(said([row("none")], true), ["서버 1개를 확인하지 못했어요", ""]);
  assert.deepEqual(said([row("full", "high", "The version you run was reported as malware"), row("none")], true), ["서버 2개 중 1개가 악성 코드로 신고된 버전이에요", "1개는 확인하지 못했어요."]);
});
