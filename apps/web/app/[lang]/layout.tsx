import type { Metadata } from "next";
import { LogoLink } from "@/app/header-logo";
import { CONTACT_EMAIL, OG_IMAGE, SITE } from "@/lib/site";
import Link from "@/app/lang-link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import { getSession } from "@/lib/auth";
import { hasLocale, LOCALES } from "@/lib/i18n/config";
import { CONNECT_TEXT } from "@/lib/connect-text";
import { getDict } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import { noticeEvents } from "@/lib/notices";
import { isAdmin, isMaker } from "@/lib/permissions";
import { SignInLink } from "@/app/auth-buttons";
import { I18nProvider, LanguageSelect } from "@/app/i18n";
import { EARLY } from "@/app/early";
import { NavTabs } from "@/app/nav-tabs";
import { NoticeBell } from "@/app/notice-bell";
import { ProfileMenu } from "@/app/profile-menu";
import { betaUser } from "@/lib/beta";
import { lastBeta } from "@/lib/beta-places";
import { getAccountsDb } from "@/db/client";
import { reviewers } from "@/lib/reviewer";
import { BundleTray } from "@/app/bundle-tray";
import { BundleHint } from "@/app/bundle-hint";
import { ThemeToggle } from "@/app/theme";
import { Icon } from "@/app/material-icon";
// Pretendard, self-hosted and split by Unicode range: a Korean page only downloads the glyph chunks it uses.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@/app/globals.css";

const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });
// Montserrat (OFL, fonts/Montserrat-OFL.txt), Latin only: Korean, Japanese and Chinese fall through to Pretendard.
const sans = localFont({ src: "../fonts/montserrat.woff2", variable: "--font-montserrat", weight: "100 900", display: "swap" });

export async function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    metadataBase: new URL(SITE),
    title: { default: t.meta.title, template: "%s · DuoM" },
    description: t.meta.description,
    keywords: ["MCP server", "MCP directory", "agent skills", "AI agent", "Claude Code", "Cursor", "Codex", "Antigravity", "Gemini CLI", "AGENTS.md rules"],
    openGraph: { type: "website", siteName: "DuoM", title: t.meta.title, description: t.meta.description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDict(lang);
  return (
    <html lang={lang} data-theme="dark" className={`${mono.variable} ${sans.variable} antialiased`} suppressHydrationWarning>
      <head>
        {/* Light by default; a saved dark choice is applied before the first paint so it never flashes light. Same rule as apply() in theme.tsx. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t==="light"||(t==="system"&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.dataset.theme="light"}catch(e){}`,
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
        {/* What the site is, for search engines and AI crawlers (schema.org). */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": `${SITE}/#org`,
                  name: "DuoM",
                  alternateName: "DuoM MCP",
                  url: SITE,
                  logo: `${SITE}/duom-mark.png`,
                  sameAs: ["https://github.com/studodoum-sys/DuoM", "https://www.npmjs.com/package/@duom/cli", "https://x.com/official_duom", "https://www.youtube.com/@DuoM-mcp", "https://www.instagram.com/duom.mcp/", "https://www.tiktok.com/@duom.mcp"],
                },
                {
                  "@type": "WebSite",
                  name: "DuoM",
                  // "DuoM" alone is also a cosmetics brand in Korea: the second name is the one people can find us by.
                  alternateName: ["DuoM MCP", "duom.cloud"],
                  url: SITE,
                  publisher: { "@id": `${SITE}/#org` },
                  description: t.meta.description,
                  inLanguage: lang,
                  potentialAction: { "@type": "SearchAction", target: `${SITE}/?q={search_term_string}`, "query-input": "required name=search_term_string" },
                },
                {
                  "@type": "WebApplication",
                  name: "DuoM",
                  url: SITE,
                  description: t.meta.description,
                  applicationCategory: "DeveloperApplication",
                  operatingSystem: "Windows, macOS, Linux",
                  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
                  publisher: { "@id": `${SITE}/#org` },
                },
              ],
            }).replace(/</g, String.fromCharCode(92) + "u003c"), // "<" escaped so third-party text can never close the script tag
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <I18nProvider lang={lang} t={t}>
          <header className="sticky top-0 z-40 mb-6 border-b border-line bg-bg">
            {/* Phones: logo and account on top, the tabs in a scrolling row underneath. From md up: one 64px row. */}
            <nav className="mx-auto flex max-w-page flex-wrap items-center gap-x-3 px-6 md:h-16 lg:gap-x-7 md:flex-nowrap">
              <LogoLink label={t.nav.home} beta={t.nav.beta} />
              <div className="order-last -mx-6 flex h-11 w-[calc(100%+3rem)] gap-6 overflow-x-auto whitespace-nowrap px-6 md:order-none md:mx-0 md:h-full md:w-auto md:gap-4 lg:gap-7 md:overflow-visible md:px-0">
                <Suspense fallback={null}>
                  <NavTabs />
                </Suspense>
              </div>
              <span aria-hidden className="hidden flex-1 md:block" />
              <Suspense fallback={<span className="h-9 w-9" />}>
                <Account />
              </Suspense>
            </nav>
          </header>
          <main className="mx-auto w-full max-w-page flex-1 px-6 pb-16">{children}</main>
          <footer className="mx-auto w-full max-w-page px-6 text-[13px] text-muted">
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 border-t border-line pb-10 pt-12 sm:grid-cols-4 lg:grid-cols-[minmax(0,1fr)_repeat(4,minmax(0,150px))]">
              <div className="col-span-full max-w-[300px] space-y-3 lg:col-span-1">
                <p className="text-pretty leading-6">{t.footer.tagline}</p>
                <p>
                  <a href={`mailto:${CONTACT_EMAIL}`} aria-label={`${t.footer.contact}: ${CONTACT_EMAIL}`} className="inline-block py-1 text-fg hover:underline">
                    {CONTACT_EMAIL}
                  </a>
                </p>
              </div>
              {(
                [
                  [t.footer.browse, [["/start", t.catalog.start], ["/skills", t.catalog.startSkills], ["/connectors", t.catalog.startConnectors], ["/topics", t.topics.nav], ["/checked", t.checked.h1], ["/fixed", t.fixed.nav], ["/malware", t.malware.nav], ["/compare", t.footer.compare]]],
                  // Guides are written in Korean only.
                  [t.footer.learn, [["/connect", t.connect.nav], ["/errors", CONNECT_TEXT[lang].nav], ["/docs", t.footer.docs], ...(lang === "ko" ? [["/ko/guides", t.footer.guides] as const] : []), ["/changelog", t.footer.changelog]]],
                  [t.footer.makers, [["/submit", t.submit.h1], ["/makers", t.footer.makersGuide]]],
                  [t.footer.policies, [["/terms", t.footer.terms], ["/privacy", t.footer.privacy], ["/report", t.footer.report]]],
                ] satisfies [string, (readonly [string, string])[]][]
              ).map(([title, links]) => (
                <div key={title}>
                  <p className="font-medium text-fg">{title}</p>
                  <ul className="mt-2">
                    {links.map(([href, label]) => (
                      <li key={href}>
                        <Link href={href} className="inline-block py-1.5 hover:text-fg">
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pb-8">
              <a href="https://github.com/studodoum-sys/DuoM" target="_blank" rel="noopener noreferrer" aria-label="DuoM on GitHub (open source)" title="GitHub" className="hover:text-fg">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3" />
                </svg>
              </a>
              <a href="https://www.npmjs.com/package/@duom/cli" target="_blank" rel="noopener noreferrer" aria-label="@duom/cli on npm" title="npm" className="hover:text-fg">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d="M1.763 0C.786 0 0 .786 0 1.763v20.474C0 23.214.786 24 1.763 24h20.474c.977 0 1.763-.786 1.763-1.763V1.763C24 .786 23.214 0 22.237 0zM5.13 5.323l13.837.019-.009 13.836h-3.464l.01-10.382h-3.456L12.04 19.17H5.113z" />
                </svg>
              </a>
              <a href="https://x.com/official_duom" target="_blank" rel="noopener noreferrer" aria-label="DuoM on X" title="X" className="hover:text-fg">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <span className="-mr-2 ml-auto flex items-center gap-1">
                <LanguageSelect plain />
                <ThemeToggle />
              </span>
            </div>
          </footer>
          <BundleTray />
          <BundleHint />
        </I18nProvider>
      </body>
    </html>
  );
}

async function Account() {
  const [session, t] = await Promise.all([getSession(), getT()]);
  if (!session)
    // Signed in, the language is in the account menu.
    return (
      <div className="flex items-center gap-2">
        <span className="relative flex items-center text-muted">
          <Icon name="language" size={18} className="pointer-events-none absolute left-2.5" />
          <LanguageSelect plain className="pl-8" />
        </span>
        <SignInLink label={t.nav.signIn} className="press btn btn-pill btn-soft h-9 px-4" />
      </div>
    );
  const u = session.user;
  // The header must not fail over a dot or a mark.
  const [times, beta, reviewer] = await Promise.all([
    noticeEvents(u.id).then((es) => es.map((e) => e.at.getTime()), () => []),
    lastBeta().then((last) => betaUser(new Date(u.createdAt), last), () => false),
    getAccountsDb().then((db) => reviewers(db, [u.id])).then((s) => s.has(u.id), () => false),
  ]);
  return (
    <div className="flex items-center gap-2">
      <NoticeBell times={times} />
      <ProfileMenu name={u.name} email={u.email} image={u.image} admin={isAdmin(u)} maker={isMaker(u)} beta={beta} reviewer={reviewer} />
    </div>
  );
}
