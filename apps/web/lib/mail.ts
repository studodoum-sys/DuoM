import nodemailer, { type Transporter } from "nodemailer";
import { fmt, localePath, pickLocale, type Locale } from "./i18n/config.ts";
import type { Dict } from "./i18n/en.ts";
import { dateLong } from "./format.ts";
import { FIX_GRACE, type LateFix } from "./maker.ts";
import { advisoryUrl, CONTACT_EMAIL, SITE } from "./site.ts";

// Two ways to send. With both set, the mailbox is the spare: it sends what Resend could not take.
// - RESEND_API_KEY + EMAIL_FROM: Resend. Reaches any address only once EMAIL_FROM is on a domain verified in Resend.
// - SMTP_USER + SMTP_PASS: a mailbox's SMTP server (Gmail by default, with an app password). Reaches any address, no domain needed.
// With neither, sign-up needs no code and "Forgot password?" is hidden.
const smtp = () => !!(process.env.SMTP_USER && process.env.SMTP_PASS);
const resend = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
export const mailConfigured = () => smtp() || resend();

let transport: Transporter | undefined;

export async function sendMail(to: string, subject: string, text: string, html?: string) {
  if (resend()) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, reply_to: CONTACT_EMAIL, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(15_000),
    }).catch((e: unknown) => {
      if (!smtp()) throw e;
      return null;
    });
    if (res?.ok) return;
    const why = res ? `resend responded ${res.status}: ${(await res.text()).slice(0, 200)}` : "resend did not answer";
    // An address Resend calls invalid is invalid for the spare too; a used-up quota or an outage is not the mail's fault.
    if (!smtp() || res?.status === 400 || res?.status === 422) throw new Error(why);
    console.error(`mail: ${why.split(":")[0]}, sent from the spare mailbox`);
  }
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 465,
    secure: (Number(process.env.SMTP_PORT) || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  // Gmail rewrites any other sender to the signed-in mailbox anyway.
  await transport.sendMail({ from: `DuoM <${process.env.SMTP_USER}>`, replyTo: CONTACT_EMAIL, to, subject, text, html });
}

// The reader's language, as the site picks it (lang cookie, then Accept-Language): auth endpoints get no route params.
export function mailLang(request?: Request) {
  const cookie = request?.headers.get("cookie")?.match(/(?:^|;\s*)lang=([^;]+)/)?.[1];
  return pickLocale(cookie, request?.headers.get("accept-language") ?? null);
}

const font = "-apple-system,BlinkMacSystemFont,'Segoe UI','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
const mono = "'SFMono-Regular',Menlo,Consolas,'Courier New',monospace";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c] ?? c);

// The frame every DuoM email shares, in the plain style of Vercel mail: white page, left-aligned text in one 465px column,
// hairline rules, a black button, a small grey footer. No logo in the body: the sender line already says DuoM. Tables and inline
// styles only: what Gmail, Naver and Outlook render. A hidden preheader gives the inbox a readable preview.
const LINE = "border:none;border-top:1px solid #eaeaea;margin:26px 0;width:100%";
const button = (href: string, label: string) =>
  `<a href="${esc(href)}" style="display:inline-block;background:#000000;color:#ffffff;border-radius:6px;padding:10px 18px;font-size:13px;line-height:20px;font-weight:600;text-decoration:none">${label}</a>`;
const para = (s: string, style = "") => `<p style="margin:0 0 16px;${style}">${s}</p>`;
const contactLine = (label: string) => `${label} <a href="mailto:${CONTACT_EMAIL}" style="color:#666666;text-decoration:underline">${CONTACT_EMAIL}</a>`;

function frame(p: { title: string; preheader: string; body: string; footer: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${p.title}</title></head>
<body style="margin:0;padding:0;background:#ffffff;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${p.preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff"><tr><td align="center" style="padding:40px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:465px;font-family:${font};color:#000000;font-size:14px;line-height:24px;word-break:keep-all;overflow-wrap:anywhere">
<tr><td style="font-size:20px;line-height:28px;font-weight:600;padding:0 0 20px">${p.title}</td></tr>
<tr><td>${p.body}</td></tr>
<tr><td><hr style="${LINE}"><p style="margin:0;font-size:12px;line-height:20px;color:#666666">${p.footer}</p></td></tr>
</table></td></tr></table></body></html>`;
}

// A code email, as Vercel writes one: what it is for, the code in large bold digits on their own line (a double-click
// selects exactly the six digits, and Gmail may offer its own "copy code" card), the expiry, and what to do if it was not you.
export function codeMailHtml(p: { title: string; lead: string; code: string; expires: string; ignore: string; contact: string }) {
  return frame({
    title: p.title,
    preheader: `${p.lead} ${p.expires}`,
    footer: contactLine(p.contact),
    body:
      para(p.lead) +
      `<p style="margin:8px 0 24px;font-family:${mono};font-size:28px;line-height:1;font-weight:700;letter-spacing:4px">${p.code}</p>` +
      para(`${p.expires} ${p.ignore}`, "margin:0"),
  });
}

// Signing up with an address that has an account: its owner is told, and nothing in this mail can change the account.
export function knownMail(d: Dict, lang: Locale) {
  const t = d.mail, signIn = SITE + localePath("/sign-in", lang), forgot = SITE + localePath("/forgot-password", lang);
  return {
    subject: t.knownTitle,
    text: `${t.knownLead}\n\n${t.knownWays}\n\n${d.signIn.signIn}: ${signIn}\n${d.signIn.forgot}: ${forgot}\n\n${t.ignore}`,
    html: frame({
      title: t.knownTitle,
      preheader: t.knownLead,
      footer: contactLine(d.footer.contact),
      body:
        para(t.knownLead) +
        para(t.knownWays) +
        para(`${button(signIn, d.signIn.signIn)} &nbsp; <a href="${forgot}" style="color:#000000;text-decoration:underline">${d.signIn.forgot}</a>`, "margin:24px 0") +
        para(t.ignore, "margin:0"),
    }),
  };
}

export type MakerFix = LateFix & { name: string; title: string; fresh: string[]; raised: string[] }; // fresh: what is new since our last email about this version. raised: what is rated high since
// To a maker, once per listed version and again for each new vulnerability in it or one now rated high: the registry still lists it although a fixed one is out.
// shortcut: English only, the language of the registry and its tools; no language is stored for makers.
export function makerMail(fixes: MakerFix[], stopUrl: string, now = Date.now()) {
  const day = (d: number) => dateLong(new Date(d), "en");
  const items = fixes.map((f) => {
    const since = Date.parse(f.since), counts = since + FIX_GRACE;
    return {
      ...f,
      page: `${SITE}/servers/${f.name}`,
      out: `Version ${f.fixed} has no known vulnerabilities. A fix has been out since ${day(since)}.`,
      todo: `To fix it, set version ${f.fixed} in server.json and run "mcp-publisher publish".`,
      then: now < counts ? `If the registry still lists ${f.listed} on ${day(counts)}, DuoM adds a risk signal about it.` : `This has lasted over 30 days, so DuoM shows a risk signal about it until the registry lists a fixed version.`,
    };
  });
  const title = items.length === 1 ? `${items[0].title}: ${items[0].fresh.length ? "a new vulnerability in the version the registry lists" : items[0].raised.length ? "a vulnerability in the version the registry lists is now rated high" : "the registry lists a version with a known vulnerability"}` : `${items.length} of your MCP servers are listed with a known vulnerability`;
  const lead = "A fixed version is out, but the official MCP registry still sends people to the old one.";
  const why = "You get this once per listed version, and again only when a new vulnerability is reported in it or one of them is rated high later, because you connected the GitHub account that publishes this server to DuoM.";
  const ids = (a: string[]) => a.map((id) => `<a href="${advisoryUrl(id, SITE)}" style="color:#000000">${esc(id)}</a>`).join(", ");
  return {
    subject: title,
    text: [title, lead, ...items.map((f) => `${f.title} (${f.pkg} ${f.listed})\n${f.fresh.length ? `New since our last email: ${f.fresh.join(", ")}\n` : ""}${f.raised.length ? `Now rated high: ${f.raised.join(", ")}\n` : ""}Known vulnerabilities in ${f.listed}: ${f.ids.join(", ")}\n${f.out}\n${f.todo}\n${f.then}\n${f.page}`), `${why}\nStop these emails: ${stopUrl}\nContact: ${CONTACT_EMAIL}`].join("\n\n"),
    html: frame({
      title: esc(title),
      preheader: lead,
      footer: `${why}<br><a href="${esc(stopUrl)}" style="color:#666666;text-decoration:underline">Stop these emails</a> · ${contactLine("Contact")}`,
      body: para(lead, "margin:0") + items.map((f) =>
        `<hr style="${LINE}"><p style="margin:0;font-size:16px;font-weight:600">${esc(f.title)}</p>` +
        `<p style="margin:0 0 10px;font-family:${mono};font-size:12px;color:#666666">${esc(`${f.pkg} ${f.listed}`)}</p>` +
        (f.fresh.length ? para(`New since our last email: ${ids(f.fresh)}`, "margin:0 0 10px;font-weight:600") : "") +
        (f.raised.length ? para(`Now rated high: ${ids(f.raised)}`, "margin:0 0 10px;font-weight:600") : "") +
        para(`Known vulnerabilities in ${esc(f.listed)}: ${ids(f.ids)}`, "margin:0 0 10px") +
        [f.out, f.todo, f.then].map((l) => para(esc(l), "margin:0 0 10px")).join("") +
        `<p style="margin:16px 0 0">${button(f.page, "Open the server page")}</p>`).join(""),
    }),
  };
}

// own: installed is the version in the user's config, not the registry's. fixed: the newest release, when nothing is known
// against it. news: what version `to` starts doing (lib/changes.ts), compare: the page that shows it.
export type WatchChange = { name: string; title: string; pkg: string; advisories: string[]; fixed: string | null; level: "high" | "medium" | "low"; major: number | null; installed: string; own: boolean; news: { to: string; lines: string[]; compare: string } | null };
type WatchMailText = { lead: string; advisory: string; fix: string; fixOwn: string; major: string; majorOwn: string; news: string; compare: string; yours: string; basis: string; view: string; promise: string; manage: string; stop: string; contact: string };
const pkgLine = (t: WatchMailText, c: WatchChange) => (c.own ? `${c.pkg}, ${t.yours}` : c.pkg);
const fixLine = (t: WatchMailText, c: WatchChange) => (c.advisories.length && c.fixed ? fmt(c.own ? t.fixOwn : t.fix, { v: c.fixed, installed: c.installed }) : "");
const majorLine = (t: WatchMailText, c: WatchChange) => (c.own ? t.majorOwn : t.major).replace("{major}", String(c.major)).replace("{installed}", c.installed);

export function watchMailText(p: { title: string; t: WatchMailText; lang: Locale; changes: WatchChange[]; stopUrl: string }) {
  const { t } = p;
  const url = (path: string) => SITE + localePath(path, p.lang);
  const blocks = p.changes.map((c) =>
    [
      `${c.title} (${pkgLine(t, c)})`,
      ...(c.advisories.length ? [t.advisory.replace("{ids}", c.advisories.join(", "))] : []),
      ...(fixLine(t, c) ? [fixLine(t, c)] : []),
      ...(c.major !== null ? [majorLine(t, c)] : []),
      ...(c.news ? [`${t.news.replace("{v}", c.news.to)}:`, ...c.news.lines.map((l) => `- ${l}`), url(c.news.compare)] : []),
      url(`/servers/${c.name}`),
    ].join("\n"),
  );
  const basis = p.changes.some((c) => c.own) ? [`${t.basis.replace(/<\/?a>/g, "")} ${url("/check")}`] : [];
  return [p.title, ...blocks, ...basis, `${t.stop}: ${p.stopUrl}`].join("\n\n");
}

export type QuietServer = { name: string; title: string; pkg: string; own: boolean; advisories: string[]; level: WatchChange["level"]; newer: string | null };
const SHOWN = 10;
// To someone whose watched servers gave no reason for an email in 30 days: what is known about them today. A problem that
// was there all along is named first, so "nothing new" is not read as "nothing wrong".
export function quietMail(p: { t: Dict["watch"]["mail"]; levels: Record<WatchChange["level"], string>; lang: Locale; servers: QuietServer[]; stopUrl: string }) {
  const { t } = p;
  const url = (path: string) => SITE + localePath(path, p.lang);
  const rank = (s: QuietServer) => (s.advisories.length ? 0 : s.newer ? 1 : 2);
  const all = [...p.servers].sort((a, b) => rank(a) - rank(b));
  const [shown, more] = [all.slice(0, SHOWN), all.length - SHOWN];
  const open = all.filter((s) => s.advisories.length).length;
  const title = fmt(open ? t.quietSubjectOpen : t.quietSubject, { n: all.length, open });
  const lead = open ? t.quietLeadOpen : fmt(t.quietLead, { n: all.length });
  const pkg = (s: QuietServer) => [s.pkg, ...(s.own ? [t.yours] : []), ...(s.newer ? [t.quietNewer.replace("{v}", s.newer)] : [])].join(", ");
  const rest = more > 0 ? [fmt(t.quietMore, { n: more })] : [];
  const link = (href: string, label: string, color = "#666666") => `<a href="${esc(href)}" style="color:${color};text-decoration:underline">${label}</a>`;
  return {
    subject: title,
    text: [
      title,
      lead,
      ...shown.map((s) => [`${s.title} (${pkg(s)})`, ...(s.advisories.length ? [t.quietOpen.replace("{ids}", s.advisories.join(", "))] : []), url(`/servers/${s.name}`)].join("\n")),
      ...rest,
      `${t.quietCheck}: ${url("/check")}`,
      `${t.quietPromise}\n${t.quietStop}: ${p.stopUrl}`,
    ].join("\n\n"),
    html: frame({
      title: esc(title),
      preheader: lead,
      footer: `${t.quietPromise}<br>${link(url("/account"), t.manage)} · ${link(p.stopUrl, t.quietStop)} · ${contactLine(t.contact)}`,
      body:
        para(lead) +
        shown
          .map(
            (s) =>
              `<p style="margin:0 0 14px">${link(url(`/servers/${s.name}`), esc(s.title), "#000000")}<br><span style="font-family:${mono};font-size:12px;line-height:20px;color:#666666">${esc(pkg(s))}</span>` +
              (s.advisories.length ? `<br>${levelWord(p.levels, s.level)}${t.quietOpen.replace("{ids}", advisoryLinks(s.advisories))}` : "") +
              "</p>",
          )
          .join("") +
        rest.map((l) => para(l, "color:#666666")).join("") +
        `<p style="margin:24px 0 0">${button(url("/check"), t.quietCheck)}</p>`,
    }),
  };
}

const levelWord = (levels: Record<WatchChange["level"], string>, l: WatchChange["level"]) => `<span style="color:${{ high: "#dc2626", medium: "#b45309", low: "#2563eb" }[l]};font-weight:600;text-transform:capitalize">${levels[l]}</span> `;
const advisoryLinks = (a: string[]) => a.map((id) => `<a href="${advisoryUrl(id, SITE)}" style="color:#000000">${esc(id)}</a>`).join(", ");

// The daily watch email: one block per changed server between hairlines, the risk word in color, a button to where the
// change can be looked at: the comparison for new behavior, else the server's page.
export function watchMailHtml(p: { title: string; t: WatchMailText; levels: Record<WatchChange["level"], string>; date: string; lang: Locale; changes: WatchChange[]; stopUrl: string }) {
  const { t } = p;
  const word = (l: WatchChange["level"]) => levelWord(p.levels, l);
  const blocks = p.changes
    .map((c) => {
      const lines = [
        c.advisories.length ? word(c.level) + t.advisory.replace("{ids}", advisoryLinks(c.advisories)) : "",
        esc(fixLine(t, c)),
        c.major !== null ? word("medium") + esc(majorLine(t, c)) : "",
        c.news ? `<strong style="font-weight:600">${esc(t.news.replace("{v}", c.news.to))}</strong>${c.news.lines.map((l) => `<br>${esc(l)}`).join("")}` : "",
      ].filter(Boolean);
      const page = SITE + localePath(`/servers/${c.name}`, p.lang);
      const go = c.news ? `${button(SITE + localePath(c.news.compare, p.lang), t.compare)} &nbsp; <a href="${page}" style="color:#000000;text-decoration:underline">${t.view}</a>` : button(page, t.view);
      return (
        `<hr style="${LINE}"><p style="margin:0;font-size:16px;font-weight:600">${esc(c.title)}</p>` +
        `<p style="margin:0 0 10px;font-family:${mono};font-size:12px;color:#666666">${esc(pkgLine(t, c))}</p>` +
        lines.map((l) => para(l, "margin:0 0 10px")).join("") +
        `<p style="margin:16px 0 0">${go}</p>`
      );
    })
    .join("");
  const lead = esc(t.lead.replace("{date}", p.date));
  const basis = p.changes.some((c) => c.own) ? `${t.basis.replace("<a>", `<a href="${SITE + localePath("/check", p.lang)}" style="color:#666666;text-decoration:underline">`)}<br>` : "";
  const manage = SITE + localePath("/account", p.lang);
  return frame({
    title: esc(p.title),
    preheader: lead,
    footer: `${basis}${t.promise}<br><a href="${manage}" style="color:#666666;text-decoration:underline">${t.manage}</a> · <a href="${esc(p.stopUrl)}" style="color:#666666;text-decoration:underline">${t.stop}</a> · ${contactLine(t.contact)}`,
    body: para(lead, "margin:0") + blocks,
  });
}
