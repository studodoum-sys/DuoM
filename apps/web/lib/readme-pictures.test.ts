import assert from "node:assert/strict";
import { test } from "node:test";
import { type Element, type Root, readmePictures } from "./readme-pictures.ts";

const el = (tagName: string, properties: Element["properties"], children: Element[] = []): Element => ({ type: "element", tagName, properties, children });
const raw = (url: string) => (/^https?:/.test(url) ? url : url.startsWith("data:") ? "" : `https://raw.test/${url}`);
const run = (...children: Element[]) => {
  const tree: Root = { type: "root", children: [el("p", {}, children)] };
  readmePictures(raw)(tree);
  const p = tree.children[0];
  return p.type === "element" ? p.children.filter((c) => c.type === "element") : [];
};
const sources = (p: Element) => p.children.flatMap((c) => (c.type === "element" && c.tagName === "source" ? [c.properties] : []));

test("a relative srcset loads from the repo", () => {
  const [p] = run(el("picture", {}, [el("source", { srcSet: "a.png 1x,b.png 2x, https://x.test/c.png 3x" }), el("img", { src: "a.png" })]));
  assert.deepEqual(sources(p), [{ srcSet: "https://raw.test/a.png 1x, https://raw.test/b.png 2x, https://x.test/c.png 3x" }]);
});

test("a source with no address left is dropped, so the img shows", () => {
  const [p] = run(el("picture", {}, [el("source", { srcSet: "data:image/png;base64,AA" }), el("img", { src: "a.png" })]));
  assert.deepEqual(p.children.map((c) => c.type === "element" && c.tagName), ["img"]);
});

test("a hostile README costs milliseconds, not minutes", () => {
  const nested = (depth: number): Element => el("picture", {}, [el("source", { media: "(prefers-color-scheme: dark)", srcSet: "d.svg" }), el("img", { src: "l.svg" }), ...(depth ? [nested(depth - 1)] : [])]);
  const t = performance.now();
  for (const s of ["a".repeat(200_000) + " z z", ",".repeat(200_000) + "a", "a" + ",".repeat(200_000) + "a", "1".repeat(200_000) + " " + "1".repeat(200_000)]) run(el("source", { srcSet: s }));
  run(el("picture", {}, [el("source", { media: "(prefers-color-scheme: dark)" + " ".repeat(200_000) + "x", srcSet: "a.png" }), el("img", { src: "a.png" })]));
  assert.equal(run(nested(200)).length, 2);
  assert.ok(performance.now() - t < 1000);
});

test("dark and light versions follow the site's theme, not the computer's", () => {
  const out = run(el("picture", {}, [
    el("source", { media: "(prefers-color-scheme: dark) and (max-width: 600px)", srcSet: "d-small.svg" }),
    el("source", { media: "(prefers-color-scheme: dark)", srcSet: "d.svg" }),
    el("source", { media: "(min-width: 900px) and (prefers-color-scheme: light)", srcSet: "l-wide.svg" }),
    el("img", { src: "l.svg" }),
  ]));
  assert.deepEqual(out.map((p) => [p.properties.className, sources(p)]), [
    [["dark-only"], [{ media: "(max-width: 600px)", srcSet: "https://raw.test/d-small.svg" }, { srcSet: "https://raw.test/d.svg" }]],
    [["light-only"], [{ media: "(min-width: 900px)", srcSet: "https://raw.test/l-wide.svg" }]],
  ]);
  assert.equal(out.every((p) => p.children.some((c) => c.type === "element" && c.tagName === "img")), true);
});
