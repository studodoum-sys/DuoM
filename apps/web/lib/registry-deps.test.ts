import { test } from "node:test";
import assert from "node:assert/strict";
import { applies, fits, pickNpm, pickPypi, pyRequires } from "./registry-deps.ts";

test("npm: a tag, else latest when the range allows it, else the highest that is not withdrawn", () => {
  const p = { tags: { latest: "2.1.0", next: "3.0.0-beta.1" }, live: ["1.0.0", "1.4.2", "2.0.0", "2.1.0", "2.2.0", "3.0.0-beta.1"], withdrawn: ["1.9.0", "0.9.0"] };
  assert.equal(pickNpm("^2.0.0", p), "2.1.0", "latest, not the higher 2.2.0");
  assert.equal(pickNpm("", p), "2.1.0");
  assert.equal(pickNpm("next", p), "3.0.0-beta.1");
  assert.equal(pickNpm("^1.0.0 || ^0.9.0", p), "1.4.2", "1.9.0 is withdrawn");
  assert.equal(pickNpm("0.9.x", p), "0.9.0", "nothing else fits");
  assert.equal(pickNpm("^7", p), null);
  assert.equal(pickNpm("github:x/y", p), null);
});

test("Python version ranges", () => {
  const yes: [string, string][] = [["1.4.5", "~=1.4.2"], ["1.9", "~=1.4"], ["1.4", "==1.4.0"], ["1.4.9", "==1.4.*"], ["2.0", ">=1,<3,!=1.5"], ["1.0.post1", ">1.0"], ["1.0rc1", "<1.0"], ["1!0.1", ">2026"], ["1.0.dev3", "<1.0a1"], ["3.0", ""]];
  const no: [string, string][] = [["1.5.0", "~=1.4.2"], ["2.0", "~=1.4"], ["1.40", "==1.4.*"], ["1.5.0", ">=1,!=1.5"], ["1.0", ">=1.0.post1"]];
  for (const [v, s] of yes) assert.equal(fits(v, s), true, `${v} ${s}`);
  for (const [v, s] of no) assert.equal(fits(v, s), false, `${v} ${s}`);
  assert.equal(fits("1.0", "about 1"), null);
});

test("PyPI: the highest that fits this Python; a pre-release only when asked for or alone", () => {
  const r = (version: string, python: string | null = null) => ({ version, python });
  const all = [r("1.9.0"), r("1.10.0"), r("2.0.0rc1"), r("1.11.0", "<3.10"), r("odd")];
  assert.equal(pickPypi(">=1", all), "1.10.0");
  assert.equal(pickPypi(">=2.0.0rc1", all), "2.0.0rc1");
  assert.equal(pickPypi(">=0.1", [r("0.1a2"), r("0.1b1"), r("0.1b1.dev1")]), null);
  assert.equal(pickPypi("", [r("0.1a2"), r("0.1b1")]), "0.1b1");
  assert.equal(pickPypi(">=3", all), null);
});

test("requirement lines: extras, other systems and direct addresses are out", () => {
  assert.equal(applies('python_version < "3.11" or (sys_platform != "win32" and extra == "x")'), false);
  assert.equal(applies('python_full_version >= "3.10.2" and platform_system in "Linux Darwin"'), true);
  assert.deepEqual([...pyRequires(["pydantic[email]>=2.11.7", "Jinja_2 (>=3,<4)", 'colorama ; sys_platform == "win32"', 'mcp<2; extra == "ai"', "x @ https://a.b/c.whl", 'numpy>=1.22; python_version < "3.11"', 'numpy>=1.26; python_version >= "3.12"', "decorator"])],
    [["pydantic", ">=2.11.7"], ["jinja-2", ">=3,<4"], ["numpy", ">=1.26"], ["decorator", ""]]);
});
