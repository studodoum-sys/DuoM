import assert from "node:assert/strict";
import { test } from "node:test";
import { avatarUrl, safeNext } from "./format.ts";

test("safeNext keeps people on this site", () => {
  for (const ok of ["/", "/account", "/ko/docs?x=//a#b", "/submit?name=a%20b"]) assert.equal(safeNext(ok), ok);
  // Browsers drop tabs and line breaks from an address, so "/<tab>/evil.example" is "//evil.example".
  for (const bad of [null, undefined, "", "account", "https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "/\n/evil.example", "/\t\\evil.example", "/\r//evil.example", "javascript:alert(1)"]) assert.equal(safeNext(bad), "/", JSON.stringify(bad));
});

test("profile pictures only from Google and GitHub: an account can name any address as its picture", () => {
  for (const ok of ["https://avatars.githubusercontent.com/u/1?v=4", "https://lh3.googleusercontent.com/a/x=s96-c"]) assert.equal(avatarUrl(ok), ok);
  for (const bad of [null, undefined, "", "x", "http://avatars.githubusercontent.com/u/1", "https://evil.example/p.gif", "https://avatars.githubusercontent.com.evil.example/x", "https://evilgoogleusercontent.com/x", "data:image/svg+xml,x"]) assert.equal(avatarUrl(bad), null, String(bad));
});
