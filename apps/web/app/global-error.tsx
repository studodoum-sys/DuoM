"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ErrorScreen } from "@/app/error-screen";
import { DEFAULT_LOCALE, hasLocale, LANG_COOKIE } from "@/lib/i18n/config";
import "./globals.css";

// The layout itself failed (header, sign-in), so this page brings its own <html>. Language: the address, else the cookie.
const read = () => {
  const first = location.pathname.split("/")[1];
  const cookie = document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=(\\w+)`))?.[1];
  return hasLocale(first) ? first : hasLocale(cookie) ? cookie : DEFAULT_LOCALE;
};

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const lang = useSyncExternalStore(() => () => {}, read, () => DEFAULT_LOCALE);
  useEffect(() => window.pageReady?.(), []); // see early.ts: without it the button here would stay held back
  return (
    <html lang={lang} data-theme="dark">
      <body className="min-h-screen px-6">
        <title>DuoM</title>
        <ErrorScreen lang={lang} error={error} retry={retry} />
      </body>
    </html>
  );
}
