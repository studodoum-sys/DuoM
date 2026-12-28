import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { makerMail, sendMail } from "./mail.ts";

test("maker email: a second one about the same version names what is new", () => {
  const f = { name: "io.github.a/b", title: "B", pkg: "@a/b", listed: "1.0.0", ids: ["GHSA-1", "GHSA-2"], fixed: "1.4.0", since: "2026-12-20" };
  const now = Date.parse("2027-01-03");
  const first = makerMail([{ ...f, fresh: [], raised: [] }], "https://x.dev/stop", now);
  assert.doesNotMatch(first.text + first.html, /New since/);
  const again = makerMail([{ ...f, fresh: ["GHSA-2"], raised: [] }], "https://x.dev/stop", now);
  assert.match(again.subject, /^B: a new vulnerability/);
  assert.match(again.text, /New since our last email: GHSA-2\nKnown vulnerabilities in 1\.0\.0: GHSA-1, GHSA-2/);
  assert.match(again.html, /New since our last email: <a .*?>GHSA-2</);
  assert.doesNotMatch(first.text + again.text, /Now rated/);
  const up = makerMail([{ ...f, fresh: [], raised: ["GHSA-1"] }], "https://x.dev/stop", now);
  assert.equal(up.subject, "B: a vulnerability in the version the registry lists is now rated high");
  assert.match(up.text, /Now rated high: GHSA-1\nKnown vulnerabilities in 1\.0\.0: GHSA-1, GHSA-2/);
  assert.match(up.html, /Now rated high: <a .*?>GHSA-1</);
});

test("Resend sends; the spare mailbox takes over when Resend cannot, but not for a bad address", async () => {
  const got: string[] = [];
  // As much of an SMTP server as nodemailer needs.
  const server = createServer((s) => {
    let data = false, all = "";
    s.write("220 x\r\n");
    s.on("error", () => {}).on("data", (d) => {
      const text = String(d);
      if (data) {
        all += text;
        if (!all.endsWith("\r\n.\r\n")) return;
        got.push(/^To: (.*)$/m.exec(all)?.[1].trim() ?? "");
        [data, all] = [false, ""];
        s.write("250 ok\r\n");
      } else if (/^EHLO/i.test(text)) s.write("250-x\r\n250 AUTH PLAIN\r\n");
      else if (/^AUTH/i.test(text)) s.write("235 ok\r\n");
      else {
        data = /^DATA/i.test(text);
        s.write(data ? "354 go\r\n" : "250 ok\r\n");
      }
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const at = server.address();
  assert.ok(at && typeof at === "object");
  const real = globalThis.fetch;
  Object.assign(process.env, { RESEND_API_KEY: "k", EMAIL_FROM: "DuoM <no-reply@example.com>", SMTP_HOST: "127.0.0.1", SMTP_PORT: String(at.port) });
  const answer = (status: number) => (globalThis.fetch = async () => new Response("{}", { status }));
  try {
    answer(429);
    await assert.rejects(sendMail("none@example.com", "s", "t"), /429/, "no spare set: the caller hears about it, as before");
    Object.assign(process.env, { SMTP_USER: "spare@example.com", SMTP_PASS: "p" });
    answer(200);
    await sendMail("resend@example.com", "s", "t");
    assert.deepEqual(got, []);
    answer(429);
    await sendMail("full@example.com", "s", "t");
    globalThis.fetch = async () => { throw new Error("down"); };
    await sendMail("down@example.com", "s", "t");
    answer(422);
    await assert.rejects(sendMail("bad@example.com", "s", "t"), /422/);
    delete process.env.RESEND_API_KEY;
    await sendMail("only@example.com", "s", "t");
    assert.deepEqual(got, ["full@example.com", "down@example.com", "only@example.com"]);
  } finally {
    globalThis.fetch = real;
    server.close();
  }
});
