import assert from "node:assert/strict";
import test from "node:test";
import { describeError, redact } from "./error-report.ts";

const ctx = { routePath: "/[lang]/account", routeType: "render" };

test("an error mail leaves out what people typed or stored", () => {
  const e = Object.assign(new Error('Failed query: select * from "user" where email = $1\nparams: jane@example.com,sk_live_abcdefghijklmnopqrstuv'), {
    digest: "123",
    cause: Object.assign(new Error('invalid input for "Jane Doe" from 203.0.113.9 https://x.test/?token=abc'), { code: "22P02" }),
  });
  const r = describeError(e, ctx, "local");
  assert.ok(r);
  for (const secret of ["jane", "Jane", "sk_live", "203.0.113", "token=abc"]) assert.ok(!r.text.includes(secret), secret);
  assert.match(r.text, /from "user"/);
  assert.match(r.text, /22P02/);
  assert.match(r.text, /오류 번호: 123/);
});

test("the same fault has one key whoever met it, another page has another", () => {
  const of = (email: string, routePath: string) => describeError(new Error(`no row for ${email}`), { ...ctx, routePath }, "local")?.key;
  assert.equal(of("a@x.test", "/a"), of("b@y.test", "/a"));
  assert.notEqual(of("a@x.test", "/a"), of("a@x.test", "/b"));
});

test("closed tabs and dead form posts are not reported; odd throws are", () => {
  assert.equal(describeError(Object.assign(new Error("x"), { code: "ECONNRESET" }), ctx, "local"), null);
  assert.equal(describeError(new Error('Failed to find Server Action "abc"'), ctx, "local"), null);
  assert.ok(describeError("just a string", ctx, "local"));
  assert.equal(describeError(new Error("Couldn't find all resumable slots by key/index during replaying. The tree doesn't match so React will fallback to client rendering."), ctx, "local"), null);
  assert.equal(redact("a  b"), "a b");
});

test("a lost database is one mail for the whole site, also when it hangs up", () => {
  const down = (code: string) => Object.assign(new Error("connect"), { code });
  const query = (q: string, code: string) => new Error(`Failed query: ${q}`, { cause: down(code) });
  const a = describeError(query("select 1", "ECONNREFUSED"), ctx, "local");
  const b = describeError(new Error("Failed to get session", { cause: query("select 2", "ECONNREFUSED") }), { ...ctx, routePath: "/b" }, "local");
  assert.ok(a && b);
  assert.equal(a.key, b.key);
  assert.ok(describeError(query("select 1", "ECONNRESET"), ctx, "local"));
});

test("apostrophes are kept, quoted text is not", () => {
  assert.equal(redact("Couldn't read 'Jane Doe', it doesn't exist"), "Couldn't read […], it doesn't exist");
  assert.equal(redact("no user 'O'Brien' here"), "no user […] here");
  assert.equal(redact("Failed query: select \"id\" from \"user\" where name = 'Jane'"), "Failed query: select \"id\" from \"user\" where name = […]");
});
