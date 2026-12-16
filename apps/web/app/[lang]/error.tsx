"use client";

import { ErrorScreen } from "@/app/error-screen";
import { useI18n } from "@/app/i18n";

// A page failed: the header and footer stay, only the page is replaced.
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen lang={useI18n().lang} error={error} retry={retry} />;
}
