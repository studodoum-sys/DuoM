import assert from "node:assert/strict";
import { test } from "node:test";
import { en } from "./i18n/en.ts";
import { safetyAnswer } from "./safety-answer.ts";

type Checked = Parameters<typeof safetyAnswer>[0];
const clean: Checked = {
  signals: [], signalCount: 0, signalLevel: null, kinds: ["npx"], version: "2.0.0", codeCheckedVersion: "2.0.0", codeCheckedAt: new Date("2026-12-26T03:00:00Z"), codeRead: true,
  serverJson: { name: "io.github.a/b", version: "2.0.0", packages: [{ registryType: "npm", identifier: "b", version: "1.9.0", transport: { type: "stdio" } }] },
  tools: null, toolsCheckedAt: null,
};
const says = (s: Partial<Checked>) => safetyAnswer({ ...clean, ...s }, en.safe, "en");

test("a clean server is never called safe, and names the package's version", () => {
  assert.match(says({}).found, /no risk signals.*not a guarantee/);
  assert.match(says({}).basis, /December 26, 2026.*version 1\.9\.0.*vulnerabilities/);
});

test("the answer never claims more than was read", () => {
  assert.match(says({ codeCheckedVersion: "1.0.0" }).basis, /not read the code of this new version yet.*December 26, 2026.*version 1\.0\.0/); // read, but an older version
  assert.equal(says({ codeCheckedVersion: "1.0.0", codeRead: false }).basis, en.safe.pending);
  assert.match(says({ codeRead: false }).basis, /could not read its code/);
  assert.equal(says({ kinds: ["remote"] }).basis, en.safe.remote);
  const image = { ...clean.serverJson, packages: [{ registryType: "oci", identifier: "x", transport: { type: "stdio" } }] } as Checked["serverJson"];
  assert.equal(says({ codeRead: false, serverJson: image }).basis, en.safe.unread);
  assert.doesNotMatch(says({ serverJson: image }).basis, /vulnerabilities/); // looked up for npm and PyPI only
});

test("signals come before anything reassuring", () => {
  const signal = { ruleId: "code.known-vuln", severity: "high", message: "m", evidence: "GHSA-1" } as Checked["signals"][number];
  assert.equal(says({ signals: [signal], signalCount: 1, signalLevel: "high" }).found, en.safe.high);
  assert.match(says({ signals: [signal], signalCount: 2, signalLevel: "medium" }).found, /before you install: 2/);
});
