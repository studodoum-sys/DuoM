"use client";

import { useState, type ReactNode } from "react";
import { useI18n } from "./i18n";

// A machine-translated document with a switch back to the original. Both are rendered on the server; this only picks one.
export function TranslatedDoc({ translated, original, pending }: { translated?: ReactNode; original: ReactNode; pending: boolean }) {
  const { t } = useI18n();
  const [showOriginal, setShowOriginal] = useState(false);
  if (!translated)
    return (
      <>
        {pending && <p className="text-[12px] text-muted">{t.item.translating}</p>}
        {original}
      </>
    );
  return (
    <>
      <p className="text-[12px] text-muted">
        {showOriginal ? t.item.showingOriginal : t.item.translatedDoc}{" "}
        <button className="underline hover:text-fg" onClick={() => setShowOriginal((v) => !v)}>
          {showOriginal ? t.item.showTranslation : t.item.showOriginal}
        </button>
      </p>
      {showOriginal ? original : translated}
    </>
  );
}
