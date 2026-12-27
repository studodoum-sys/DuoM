import { test } from "node:test";
import assert from "node:assert/strict";
import { observeResult, startCheck } from "./check-progress.ts";

test("each selection or paste counts once, including when the result is shown after a retry", () => {
  const events: string[] = [];
  const send = (event: string) => events.push(event);
  const first = startCheck(send);
  const second = startCheck(send);
  assert.deepEqual(events, ["check", "check"]);
  second.seen();
  second.seen();
  first.seen();
  assert.deepEqual(events, ["check", "check", "result", "result"]);
});

test("background, offscreen and discarded results are not views", (t) => {
  const page = Object.assign(new EventTarget(), { visibilityState: "hidden" });
  let intersect!: (ratio: number) => void;
  class Observer {
    constructor(callback: (entries: { intersectionRatio: number }[]) => void) {
      intersect = (ratio) => callback([{ intersectionRatio: ratio }]);
    }
    observe() {}
    disconnect() {}
  }
  Object.assign(globalThis, { document: page, IntersectionObserver: Observer });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "IntersectionObserver");
  });
  const events: string[] = [];
  const run = startCheck((event) => events.push(event));
  const stop = observeResult({} as Element, run.seen);
  intersect(1);
  stop();
  page.visibilityState = "visible";
  page.dispatchEvent(new Event("visibilitychange"));
  intersect(1);
  observeResult({} as Element, run.seen);
  intersect(0.25);
  page.visibilityState = "hidden";
  intersect(1);
  assert.deepEqual(events, ["check"]);
  page.visibilityState = "visible";
  page.dispatchEvent(new Event("visibilitychange"));
  assert.deepEqual(events, ["check", "result"]);
});
