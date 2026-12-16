"use client";

import { localePath, type Locale } from "@/lib/i18n/config";
import { ERROR_TEXT } from "@/lib/error-text";
import { CONTACT_EMAIL } from "@/lib/site";

// What a visitor sees when a page fails. Plain links: the app's own navigation may be what broke.
export function ErrorScreen({ lang, error, retry }: { lang: Locale; error: unknown; retry: () => void }) {
  const t = ERROR_TEXT[lang];
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  return (
    <div role="alert" className="mx-auto max-w-[560px] py-20 sm:py-28">
      <h1 className="text-[28px] font-semibold tracking-[-0.02em] sm:text-[34px]">{t.title}</h1>
      <p className="mt-3 text-[16px] leading-relaxed text-muted">{t.body}</p>
      <div className="mt-8 flex flex-wrap gap-2">
        <button onClick={retry} className="press btn btn-main">{t.retry}</button>
        <a href={localePath("/", lang)} className="press btn btn-soft">{t.home}</a>
      </div>
      <p className="mt-10 text-[13px] leading-6 text-muted">
        {t.contact} <a href={`mailto:${CONTACT_EMAIL}`} className="text-fg underline underline-offset-2">{CONTACT_EMAIL}</a>
        {digest && <span className="block">{t.code}: <span className="font-mono">{digest}</span></span>}
      </p>
    </div>
  );
}
