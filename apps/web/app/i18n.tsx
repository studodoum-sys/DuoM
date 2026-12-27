"use client";

import { createContext, useContext, useEffect } from "react";
import { LANG_COOKIE, LOCALE_NAMES, LOCALES, stripLocale, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n";

// The reader's dictionary for client components, set once by the root layout.
const Ctx = createContext<{ lang: Locale; t: Dict } | null>(null);

export function I18nProvider({ lang, t, children }: { lang: Locale; t: Dict; children: React.ReactNode }) {
  useEffect(() => window.pageReady?.(), []); // see early.ts
  return <Ctx.Provider value={{ lang, t }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n outside I18nProvider");
  return v;
}

// Saves the choice in a cookie (read by the proxy) and reloads the page at its plain address, so a /ko/... address
// doesn't keep its language, and every part of the page, server-rendered or not, switches.
export function setLanguage(l: Locale) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
  location.assign(stripLocale(location.pathname) + location.search);
}

export function LanguageSelect({ className = "", label, plain = false }: { className?: string; label?: string; plain?: boolean }) {
  const { lang, t } = useI18n();
  return (
    <select
      aria-label={label ?? t.menu.language}
      value={lang}
      onChange={(e) => setLanguage(e.target.value as Locale)}
      className={`h-9 rounded-btn bg-bg px-3 text-[13px] ${plain ? "text-muted transition-colors hover:bg-surface hover:text-fg" : "border border-line text-fg"} ${className}`}
    >
      {LOCALES.map((l) => (
        <option key={l} value={l}>
          {LOCALE_NAMES[l]}
        </option>
      ))}
    </select>
  );
}
