import assert from "node:assert/strict";
import { test } from "node:test";
import { myVersion } from "./my-version.ts";

const KEY = "npm:@modelcontextprotocol/server-filesystem";
// What /api/v1/audit and /api/v1/pins answer, cut to what is read here.
const ask = (vulns: string[] | null, pin = "2.5.0", signals: object[] = []) =>
  (async (path: string) =>
    Response.json(
      path.endsWith("/pins")
        ? { results: [{ state: "ok", pin: { version: pin, at: 1, newest: "3.0.0", newestAt: 2, why: "wait" } }] }
        : { results: [{ key: KEY, version: "2026.8.31", vulns, vulnLevel: vulns?.length ? "medium" : null, makerOnly: vulns, item: { title: "Filesystem", version: "3.0.0", url: "https://duom.cloud/servers/a/fs", signals } }] },
    )) as typeof fetch;

test("a version with problems: how many, how bad, and the version to change to", async () => {
  assert.deepEqual(await myVersion(KEY, "2026.8.31", ask(["GHSA-aaaa-bbbb-cccc", "GHSA-aaaa-bbbb-dddd"])), { count: 2, severity: "medium", to: "2.5.0", watch: `a/fs@${KEY}@2026.8.31` });
});

test("a version without problems has nothing to change", async () => {
  assert.deepEqual(await myVersion(KEY, "2026.8.31", ask([])), { count: 0, severity: null, to: null, watch: `a/fs@${KEY}@2026.8.31` });
});

test("no answer is never shown as no problems", async () => {
  assert.equal(await myVersion(KEY, "2026.8.31", ask(null)), null);
  assert.equal(await myVersion(KEY, "2026.8.31", (async () => new Response("", { status: 503 })) as typeof fetch), null);
});

test("problems stay problems when no version is recommended", async () => {
  const risky = { ruleId: "code.obfuscated", severity: "high", message: "x", evidence: "y" };
  const r = await myVersion(KEY, "2026.8.31", ask(["GHSA-aaaa-bbbb-cccc"], "2.5.0", [risky]));
  assert.equal(r?.count, null);
  assert.equal(r?.to, null);
});
