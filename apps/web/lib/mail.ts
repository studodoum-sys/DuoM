import nodemailer, { type Transporter } from "nodemailer";
import { getDict } from "./i18n";
import { localePath, pickLocale, type Locale } from "./i18n/config";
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
    await transport.sendMail({ from: `DuoM <${process.env.SMTP_USER}>`, replyTo: CONTACT_EMAIL, to, subject, text, html });
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, reply_to: CONTACT_EMAIL, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`resend responded ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

// The reader's language, as the site picks it (lang cookie, then Accept-Language): auth endpoints get no route params.
export function mailT(request?: Request) {
  const cookie = request?.headers.get("cookie")?.match(/(?:^|;\s*)lang=([^;]+)/)?.[1];
  return getDict(pickLocale(cookie, request?.headers.get("accept-language") ?? null));
}

const font = "-apple-system,BlinkMacSystemFont,'Segoe UI','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
const mono = "'SFMono-Regular',Menlo,Consolas,'Courier New',monospace";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c] ?? c);

// The frame every DuoM email shares: a black band with the logo, a white card, a quiet footer. Tables and inline styles
// only: what Gmail, Naver and Outlook render. A hidden preheader gives the inbox a readable preview.
function frame(p: { title: string; preheader: string; rows: string; footer: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${p.title}</title></head>
<body style="margin:0;padding:0;background:#f5f5f4;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${p.preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:40px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e7e5e4;border-radius:20px;overflow:hidden;font-family:${font};color:#0d0c0c">
<tr><td align="center" style="background:#0d0c0c;padding:30px 32px"><img src="${SITE}/duom-logo-white.png" width="140" height="36" alt="DuoM" style="display:block;border:0"></td></tr>
<tr><td style="padding:40px 40px 0;font-size:24px;line-height:1.3;font-weight:700;letter-spacing:-0.3px">${p.title}</td></tr>
${p.rows}
<tr><td style="padding:22px 40px;background:#fafaf9;border-top:1px solid #f0efee;font-size:12px;line-height:1.7;color:#a8a29e">${p.footer}<br><a href="${SITE}" style="color:#57534e;text-decoration:none;font-weight:600">${SITE.replace(/^https?:\/\//, "")}</a> · MCP servers, skills, stacks and rules, checked before you install</td></tr>
</table></td></tr></table></body></html>`;
}
const contactLine = (label: string) => `${label} <a href="mailto:${CONTACT_EMAIL}" style="color:#57534e;text-decoration:underline">${CONTACT_EMAIL}</a>`;

// A code email: a heading, one line on what it is for, the code in large spaced digits on its own black box (a
// double-click selects exactly the six digits), the expiry.
export function codeMailHtml(p: { title: string; lead: string; code: string; expires: string; ignore: string; contact: string }) {
  return frame({
    title: p.title,
    preheader: `${p.lead} ${p.expires}`,
    footer: contactLine(p.contact),
    rows: `<tr><td style="padding:12px 40px 0;font-size:15px;line-height:1.7;color:#44403c">${p.lead}</td></tr>
<tr><td style="padding:28px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0d0c0c;border-radius:14px"><tr><td align="center" style="padding:26px 0 26px 14px;font-family:${mono};font-size:38px;line-height:1;font-weight:700;letter-spacing:14px;color:#ffffff">${p.code}</td></tr></table></td></tr>
<tr><td align="center" style="padding:16px 40px 0"><span style="display:inline-block;background:#f5f5f4;border-radius:999px;padding:6px 14px;font-size:13px;color:#57534e">⏱ ${p.expires}</span></td></tr>
<tr><td style="padding:28px 40px 36px;font-size:13px;line-height:1.7;color:#78716c">${p.ignore}</td></tr>`,
  });
}

export type WatchChange = { name: string; title: string; pkg: string; advisories: string[]; high: boolean; major: number | null; installed: string };
type WatchMailText = { lead: string; high: string; warn: string; advisory: string; major: string; view: string; promise: string; manage: string; stop: string; contact: string };

// The daily watch email: one hairline row per changed server, the risk word in color, links to act on.
export function watchMailHtml(p: { title: string; t: WatchMailText; date: string; lang: Locale; changes: WatchChange[]; stopUrl: string }) {
  const { t } = p;
  const word = (high: boolean) => `<span style="color:${high ? "#dc2626" : "#b45309"};font-weight:600">${high ? t.high : t.warn}</span> `;
  const ids = (a: string[]) => a.map((id) => `<a href="https://github.com/advisories/${encodeURIComponent(id)}" style="color:#0d0c0c">${esc(id)}</a>`).join(", ");
  const rows = p.changes
    .map((c, i) => {
      const lines = [
        c.advisories.length ? word(c.high) + t.advisory.replace("{ids}", ids(c.advisories)) : "",
        c.major !== null ? word(false) + esc(t.major.replace("{major}", String(c.major)).replace("{installed}", c.installed)) : "",
      ].filter(Boolean);
      const last = i === p.changes.length - 1 ? ";border-bottom:1px solid #e7e5e4" : "";
      return `<tr><td style="padding:18px 0;border-top:1px solid #e7e5e4${last}">
<div style="font-size:16px;font-weight:700">${esc(c.title)}</div>
<div style="font-family:${mono};font-size:12px;color:#78716c;padding-top:2px">${esc(c.pkg)}</div>
${lines.map((l) => `<div style="font-size:14px;line-height:1.7;padding-top:8px">${l}</div>`).join("")}
<div style="font-size:13px;padding-top:8px"><a href="${SITE}${localePath(`/servers/${c.name}`, p.lang)}" style="color:#57534e">${t.view}</a></div></td></tr>`;
    })
    .join("");
  const lead = esc(t.lead.replace("{date}", p.date));
  return frame({
    title: p.title,
    preheader: lead,
    footer: `<a href="${SITE}${localePath("/account", p.lang)}" style="color:#57534e;text-decoration:underline">${t.manage}</a> &nbsp; <a href="${esc(p.stopUrl)}" style="color:#57534e;text-decoration:underline">${t.stop}</a><br>${contactLine(t.contact)}`,
    rows: `<tr><td style="padding:12px 40px 0;font-size:15px;line-height:1.7;color:#44403c">${lead}</td></tr>
<tr><td style="padding:28px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr>
<tr><td style="padding:24px 40px 36px;font-size:13px;line-height:1.7;color:#78716c">${t.promise}</td></tr>`,
  });
}
