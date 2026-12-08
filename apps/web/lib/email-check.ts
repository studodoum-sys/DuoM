// Catches addresses that can't receive mail before a code is sent to them. A mailbox can't be proven to exist
// without sending, so this rejects only what certainly fails: a bad shape, an ID the big providers don't allow,
// or a domain with no mail server.
import { resolveMx } from "node:dns/promises";

import { type EmailProblem, RULES, shapeProblem } from "./email-shape.ts";
export type { EmailProblem };

const mx = new Map<string, boolean>();
export async function emailProblem(email: string): Promise<EmailProblem | null> {
  const shape = shapeProblem(email);
  if (shape) return shape;
  const domain = email.trim().toLowerCase().split("@")[1];
  if (RULES[domain]) return null;
  if (!mx.has(domain)) {
    // A lookup that fails for another reason (timeout, DNS down) lets the address through rather than block sign-up.
    const ok = await Promise.race([
      resolveMx(domain).then((r) => r.length > 0, (e: { code?: string }) => !["ENOTFOUND", "ENODATA"].includes(e.code ?? "")),
      new Promise<boolean>((r) => setTimeout(() => r(true), 3000)),
    ]);
    mx.set(domain, ok);
  }
  return mx.get(domain) ? null : "domain";
}
