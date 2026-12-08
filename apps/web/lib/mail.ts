import nodemailer, { type Transporter } from "nodemailer";
import { getDict } from "./i18n";
import { pickLocale } from "./i18n/config";
import { CONTACT_EMAIL, SITE } from "./site";

// Account emails (sign-up code, password reset code). Two ways, the first one set wins:
// - SMTP_USER + SMTP_PASS: a mailbox's SMTP server (Gmail by default, with an app password). Reaches any address, no domain needed.
// - RESEND_API_KEY + EMAIL_FROM: Resend. Reaches any address only once EMAIL_FROM is on a domain verified in Resend.
// With neither, sign-up needs no code and "Forgot password?" is hidden.
const smtp = () => !!(process.env.SMTP_USER && process.env.SMTP_PASS);
export const mailConfigured = () => smtp() || !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

let transport: Transporter | undefined;

export async function sendMail(to: string, subject: string, text: string, html?: string) {
  if (smtp()) {
    transport ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT) || 465,
      secure: (Number(process.env.SMTP_PORT) || 465) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    // Gmail rewrites any other sender to the signed-in mailbox anyway.
    await transport.sendMail({ from: `DuoM <${process.env.SMTP_USER}>`, to, subject, text, html });
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`resend responded ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

// The reader's language, as the site picks it (lang cookie, then Accept-Language): auth endpoints get no route params.
export function mailT(request?: Request) {
  const cookie = request?.headers.get("cookie")?.match(/(?:^|;\s*)lang=([^;]+)/)?.[1];
  return getDict(pickLocale(cookie, request?.headers.get("accept-language") ?? null));
}

// A code email: logo, one line saying what it is for, the code large in its own box (a double-click or long-press
// selects exactly the six digits), then the expiry and contact. Tables and inline styles only: what Gmail and Outlook render.
export function codeMailHtml(p: { lead: string; code: string; expires: string; ignore: string; contact: string }) {
  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f3f4f6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;font-family:${font};color:#18181b">
<tr><td style="padding:32px 32px 8px"><img src="${SITE}/duom-wordmark-light.png" width="120" height="29" alt="DuoM" style="display:block;border:0"></td></tr>
<tr><td style="padding:16px 32px 0;font-size:16px;line-height:1.6">${p.lead}</td></tr>
<tr><td style="padding:20px 32px"><div style="background:#f4f4f4;border:1px solid #e4e4e4;border-radius:12px;padding:20px 0 20px 10px;text-align:center;font-family:'SFMono-Regular',Consolas,'Courier New',monospace;font-size:40px;font-weight:700;letter-spacing:10px;color:#0d0c0c">${p.code}</div></td></tr>
<tr><td style="padding:0 32px;font-size:14px;line-height:1.6;color:#52525b">${p.expires}<br>${p.ignore}</td></tr>
<tr><td style="padding:24px 32px 32px;font-size:12px;line-height:1.6;color:#a1a1aa;border-top:1px solid #f0f0f2">${p.contact} <a href="mailto:${CONTACT_EMAIL}" style="color:#0d0c0c;text-decoration:none">${CONTACT_EMAIL}</a> · <a href="${SITE}" style="color:#0d0c0c;text-decoration:none">${SITE.replace(/^https?:\/\//, "")}</a></td></tr>
</table></td></tr></table></body></html>`;
}
