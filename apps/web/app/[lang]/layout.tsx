import type { Metadata } from "next";
import { CONTACT_EMAIL, OG_IMAGE, SITE } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JetBrains_Mono } from "next/font/google";
import { getSession } from "@/lib/auth";
import { hasLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import { isAdmin, isMaker } from "@/lib/permissions";
import { SignInLink } from "@/app/auth-buttons";
import { I18nProvider, LanguageSelect } from "@/app/i18n";
import { NavTabs } from "@/app/nav-tabs";
import { ProfileMenu } from "@/app/profile-menu";
// Pretendard, self-hosted and split by Unicode range: a Korean page only downloads the glyph chunks it uses.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@/app/globals.css";

const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export async function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    metadataBase: new URL(SITE),
    title: { default: t.meta.title, template: "%s · DuoM" },
    description: t.meta.description,
    keywords: ["MCP server", "MCP directory", "agent skills", "AI agent", "Claude Code", "Cursor", "Codex", "Gemini CLI", "AGENTS.md rules"],
    openGraph: { type: "website", siteName: "DuoM", title: t.meta.title, description: t.meta.description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDict(lang);
  return (
    <html lang={lang} className={`${mono.variable} antialiased`} suppressHydrationWarning>
      <head>
        {/* The saved theme, applied before the first paint so a light-mode page never flashes dark. Same rule as apply() in theme.tsx. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t==="light"||(t==="system"&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.dataset.theme="light"}catch(e){}`,
          }}
        />
        {/* What the site is, for search engines and AI crawlers (schema.org). */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  name: "DuoM",
                  url: SITE,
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
                  sameAs: ["https://x.com/official_duom", "https://github.com/studodoum-sys/DuoM"],
                },
              ],
            }).replace(/</g, String.fromCharCode(92) + "u003c"), // "<" escaped so third-party text can never close the script tag
          }}
        />
      </head>
      <body className="min-h-screen">
        <I18nProvider lang={lang} t={t}>
          <header className="mb-6 border-b border-line">
            {/* Phones: logo and account on top, the tabs in a scrolling row underneath. From sm up: one 64px row. */}
            <nav className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-7 px-6 sm:h-16 sm:flex-nowrap">
              <Link href="/" aria-label={t.nav.home} className="mr-auto flex h-14 items-center sm:h-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/duom-wordmark-dark.png" alt="DuoM" width={94} height={28} className="logo-dark h-7 w-auto" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/duom-wordmark-light.png" alt="DuoM" width={94} height={28} className="logo-light hidden h-7 w-auto" />
              </Link>
              <div className="order-last -mx-6 flex h-11 w-[calc(100%+3rem)] gap-6 overflow-x-auto whitespace-nowrap px-6 sm:order-none sm:mx-0 sm:h-full sm:w-auto sm:gap-7 sm:overflow-visible sm:px-0">
                <Suspense fallback={null}>
                  <NavTabs />
                </Suspense>
              </div>
              <LanguageSelect className="hidden h-8 sm:block" />
              <Suspense fallback={<span className="h-9 w-9" />}>
                <Account />
              </Suspense>
            </nav>
          </header>
          <main className="mx-auto max-w-[1280px] px-6 pb-16">{children}</main>
          <footer className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-6 py-8 text-[13px] text-muted">
            <span>{t.footer.tagline}</span>
            <span>
              {t.footer.contact}:{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-fg hover:underline">
                {CONTACT_EMAIL}
              </a>
            </span>
            <span className="flex-1" />
            {(
              [
                ["/docs", t.footer.docs],
                ["/makers", t.footer.makers],
                ["/report", t.footer.report],
                ["/terms", t.footer.terms],
                ["/privacy", t.footer.privacy],
              ] as const
            ).map(([href, label]) => (
              <Link key={href} href={href} className="hover:text-fg">
                {label}
              </Link>
            ))}
            <a href="https://x.com/official_duom" target="_blank" rel="noopener noreferrer" aria-label="DuoM on X" title="X" className="hover:text-fg">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            {/* Anyone can switch language here, signed in or not. */}
            <LanguageSelect className="sm:hidden" />
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}

async function Account() {
  const [session, t] = await Promise.all([getSession(), getT()]);
  if (!session)
    return <SignInLink label={t.nav.signIn} className="press rounded-full border border-line px-4 py-1.5 text-[14px] font-medium text-fg transition-colors hover:border-muted hover:bg-surface" />;
  const u = session.user;
  return <ProfileMenu name={u.name} email={u.email} image={u.image} admin={isAdmin(u)} maker={isMaker(u)} />;
}
