// Pure email checks, shared by the sign-up form (as you type) and the server (lib/email-check.ts).
export type EmailProblem = "format" | "mailbox" | "domain";

const SHAPE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
// What each provider allows as an ID (the part before @). Gmail ignores dots and anything after "+".
export const RULES: Record<string, (id: string) => boolean> = {
  "gmail.com": (id) => /^[a-z0-9]{6,30}$/.test(id.split("+")[0].replaceAll(".", "")),
  "googlemail.com": (id) => /^[a-z0-9]{6,30}$/.test(id.split("+")[0].replaceAll(".", "")),
  "naver.com": (id) => /^[a-z0-9_-]{5,20}$/.test(id),
};

export function shapeProblem(email: string): EmailProblem | null {
  const e = email.trim().toLowerCase();
  if (!SHAPE.test(e)) return "format";
  const [id, domain] = e.split("@");
  return RULES[domain] && !RULES[domain](id) ? "mailbox" : null;
}

