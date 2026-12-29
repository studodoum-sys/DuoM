import assert from "node:assert/strict";
import { test } from "node:test";
import { matchSource } from "./source-match.ts";

const file = (path: string, text: string) => ({ path, text });
const source = file("src/a.ts", 'export const url: string = "https://example.org/a  b";');
const output = "export const url = 'https://example.org/a  b';";
const check = (text: string) => matchSource("npm", [file("dist/a.js", text)], [source]);

test("compiled output preserves literal values and all statements", async () => {
  assert.equal((await check("#!node\r\n/* ok */ " + output)).same, 1);
  for (const bad of [output + "\nrun();", output.replace(".org", ".com"), output.replace("  ", " "), "evil();"])
    assert.deepEqual((await check(bad)).other, ["dist/a.js"]);
});

test("extra code and unread files are unexplained", async () => {
  const pkg = [file("a.js", output), file("extra.cjs", "run()"), file("empty.jsx", " "), file("a.md", "docs")];
  assert.deepEqual(await matchSource("npm", pkg, [source]), { files: 2, same: 1, other: ["extra.cjs"] });
  assert.equal((await matchSource("npm", Array(25).fill(source).map(() => pkg[0]), [source], 0)).other.length, 20);
  assert.equal((await matchSource("npm", [], [])).files, 0);
});

test("relative extension rewriting cannot change import destination", async () => {
  const src = [file("a.ts", 'import "./b.ts";')];
  assert.equal((await matchSource("npm", [file("a.js", 'import "./b.js";')], src)).same, 1);
  assert.equal((await matchSource("npm", [file("a.js", 'import "./c.js";')], src)).same, 0);
});

test("whole-file joins retain properties, identifiers, literals and call boundaries", async () => {
  const src = [file("one.js", "const obj = { x: 3 };"), file("two.js", "use(obj.x);")];
  const bundle = src.map(s => s.text).join("\n");
  const count = (code: string) => matchSource("npm", [file("dist/index.mjs", code)], src);
  assert.equal((await count(bundle)).same, 1);
  for (const bad of [bundle + "run();", bundle.replace(".x", ".y"), bundle.replace("3", "4"),
    bundle.replaceAll("obj", "obj2").replace(".x", ".y"), bundle.replaceAll("obj", "obj2").replace("3", "4")])
    assert.equal((await count(bad)).same, 0);
});

test("Python version assignments and startup files", async () => {
  const v = "__version__ = version = '1.2.3'\n__version_tuple__ = version_tuple = (1, 2, 3)";
  const pkg = [file("p/_version.py", v), file("_version.py", v + "\nimport evil"),
    file("startup.pth", "import evil"), file("p/a.py", "\uFEFFpass\r\n ")];
  assert.deepEqual(await matchSource("pypi", pkg, [file("a.py", "pass")]),
    { files: 4, same: 2, other: ["_version.py", "startup.pth"] });
});

test("comments are empty, but a second statement and a repeated chunk count", async () => {
  const src = [file("one.js", "start();"), file("two.js", "stop();")];
  assert.equal((await matchSource("npm", [file("a.js", "/* ok */ // ok")], [])).files, 0);
  assert.equal((await matchSource("pypi", [file("a.py", "# ok")], [])).files, 0);
  assert.equal((await matchSource("npm", [file("a.js", "start(); stop(); stop();")], src)).same, 0);
  assert.equal((await matchSource("pypi", [file("a.pth", "import evil")], [file("a.py", "import evil")])).same, 0);
});

test("line breaks and template contents can change execution", async () => {
  const src = [file("a.ts", "function f() { return value; }")];
  assert.equal((await matchSource("npm", [file("a.js", "function f() { return\nvalue; }")], src)).same, 0);
  assert.equal((await matchSource("npm", [file("a.js", "send(`a b`)")], [file("a.ts", "send(`a  b`)")])).same, 0);
});

test("memory-only rebuild checks the whole bundle and every external", async () => {
  const src = [file("src/index.ts", 'import { a } from "./a.js"; console.log(a);'),
    file("src/a.ts", 'export const a: string = "good";')];
  const output = 'var a = "good"; console.log(a);';
  const run = (text: string) => matchSource("npm", [file("dist/index.js", text)], src);
  assert.equal((await run(output)).same, 1);
  for (const bad of [output + "evil();", output.replace("good", "bad"), 'import "evil";' + output])
    assert.equal((await run(bad)).same, 0);
  assert.equal((await matchSource("npm", [file("dist/index.js", output), file("dist/chunk-XX.js", "evil()")], src)).same, 0);
});

test("split outputs follow the same chunk graph despite hash changes", async () => {
  const src = [file("src/index.ts", 'import { a } from "./a"; console.log(a);'),
    file("src/cli.ts", 'import { a } from "./a"; console.warn(a);'), file("src/a.ts", "export const a = 1;")];
  const pkg = [file("dist/index.js", 'import { a } from "./chunk-XX.js"; console.log(a);'),
    file("dist/cli.js", 'import { a } from "./chunk-XX.js"; console.warn(a);')];
  const run = (n: number) => matchSource("npm", [...pkg, file("dist/chunk-XX.js", "var a = " + n + "; export { a };")], src);
  assert.equal((await run(1)).same, 3);
  assert.equal((await run(2)).same, 0);
});

test("only the package version can be inlined and config is never executed", async () => {
  const src = [file("src/index.ts", "console.log(__VERSION__);"),
    file("tsup.config.ts", "throw Error(); export default { define: { __VERSION__: 'evil()' } }")];
  const run = (body: string) => matchSource("npm", [file("package.json", '{"version":"1.2.3"}'), file("index.js", body)], src);
  assert.equal((await run('console.log("1.2.3");')).same, 1);
  assert.equal((await run("console.log(evil());")).same, 0);
  assert.equal((await run('console.log("9.9.9");')).same, 0);
});

test("tsc inlines local const enums without inventing new values", async () => {
  const src = [file("a.ts", "const enum Flag { Good = 7 } export const n = Flag.Good;")];
  const run = (n: number) => matchSource("npm", [file("a.js", "export const n = " + n + ";")], src);
  assert.equal((await run(7)).same, 1);
  assert.equal((await run(8)).same, 0);
});

test("only configured aliases resolve and missing source stays unexplained", async () => {
  const entry = file("src/index.ts", 'import { a } from "@/a"; console.log(a);');
  const config = file("tsconfig.json", '{"compilerOptions":{"paths":{"@/*":["src/*"]}}}');
  const pkg = [file("dist/index.js", "var a = 7; console.log(a);")];
  const src = [entry, file("src/a.ts", "export const a = 7;")];
  assert.equal((await matchSource("npm", pkg, [...src, config])).same, 1);
  assert.equal((await matchSource("npm", pkg, src)).same, 0);
  assert.equal((await matchSource("npm", pkg, [entry, config])).same, 0);
});

test("CommonJS output and compact bundles retain calls", async () => {
  const src = [file("src/index.ts", 'import { n } from "./n"; console.log(n);'), file("src/n.ts", "export const n = 42;")];
  const compact = (text: string) => matchSource("npm", [file("index.cjs", text)], src);
  assert.equal((await compact("console.log(42);")).same, 1);
  assert.equal((await compact("console.log(41);")).same, 0);
  const common = '"use strict"; Object.defineProperty(exports, "__esModule", { value: true }); exports.n = void 0; exports.n = 42;';
  assert.equal((await matchSource("npm", [file("n.js", common)], src)).same, 1);
});
