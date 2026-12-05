import nodemailer, { type Transporter } from "nodemailer";
import { getDict } from "./i18n";
import { pickLocale } from "./i18n/config";

// Account emails (sign-up code, password reset code). Two ways, the first one set wins:
// - SMTP_USER + SMTP_PASS: a mailbox's SMTP server (Gmail by default, with an app password). Reaches any address, no domain needed.
// - RESEND_API_KEY + EMAIL_FROM: Resend. Reaches any address only once EMAIL_FROM is on a domain verified in Resend.
// With neither, sign-up needs no code and "Forgot password?" is hidden.
const smtp = () => !!(process.env.SMTP_USER && process.env.SMTP_PASS);
export const mailConfigured = () => smtp() || !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

let transport: Transporter | undefined;

export async function sendMail(to: string, subject: string, text: string) {
  if (smtp()) {
    transport ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT) || 465,
      secure: (Number(process.env.SMTP_PORT) || 465) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    // Gmail rewrites any other sender to the signed-in mailbox anyway.
    await transport.sendMail({ from: `DuoM <${process.env.SMTP_USER}>`, to, subject, text });
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`resend responded ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

// The reader's language, as the site picks it (lang cookie, then Accept-Language): auth endpoints get no route params.
export function mailT(request?: Request) {
  const cookie = request?.headers.get("cookie")?.match(/(?:^|;\s*)lang=([^;]+)/)?.[1];
  return getDict(pickLocale(cookie, request?.headers.get("accept-language") ?? null));
}
