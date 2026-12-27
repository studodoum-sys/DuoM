import assert from "node:assert/strict";
import test from "node:test";
import { pathOn, systemOf } from "./system.ts";

test("a config path is written for the reader's own system", () => {
  const ua = (x: string) => systemOf(`Mozilla/5.0 (${x}) AppleWebKit/537.36`);
  assert.deepEqual([ua("Windows NT 10.0; Win64; x64"), ua("Macintosh; Intel Mac OS X 10_15_7"), ua("X11; Linux x86_64"), ua("X11; CrOS x86_64 14541.0.0")], ["win32", "darwin", "linux", "linux"]);
  const code = { default: "~/.config/Code/User/mcp.json", win32: "%APPDATA%/Code/User/mcp.json", darwin: "~/Library/Application Support/Code/User/mcp.json" };
  assert.deepEqual([pathOn(code, "win32"), pathOn(code, "darwin"), pathOn(code, "linux")], ["%APPDATA%\\Code\\User\\mcp.json", code.darwin, code.default]);
  const cursor = { default: "~/.cursor/mcp.json" };
  assert.deepEqual([pathOn(cursor, "win32"), pathOn(cursor, "darwin"), pathOn(cursor, "linux")], ["%USERPROFILE%\\.cursor\\mcp.json", cursor.default, cursor.default]);
});
