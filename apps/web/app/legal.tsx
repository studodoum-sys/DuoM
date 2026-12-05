import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";

// Shared layout for the Terms and Privacy pages. Drafts: every blank the operator must fill is written [[채울 것: …]].
// Korean and English are written out; Japanese and Chinese show the English text with a note until translated.
export async function Legal({ title, updated, path, children }: { title: string; updated: string; path: string; children: React.ReactNode }) {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  return (
    <article className="mx-auto max-w-[720px] space-y-4 pt-8 text-[15px] leading-relaxed [&_h2]:pt-6 [&_h2]:text-[17px] [&_h2]:font-semibold [&_h3]:pt-2 [&_h3]:text-[15px] [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li]:text-muted [&_p]:text-muted [&_table]:w-full [&_table]:border-collapse [&_table]:text-[13px] [&_td]:border [&_td]:border-line [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_td]:text-muted [&_th]:border [&_th]:border-line [&_th]:bg-surface [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-medium">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-[13px]">{fmt(t.legal.updated, { date: updated })}</p>
      <div className="space-y-1 rounded-lg border border-line px-3 py-2 text-[13px]">
        <p className="!text-fg">{t.legal.draft}</p>
        <p>
          {t.legal.baseLang}
          {lang !== "en" && (
            <>
              {" "}
              {/* /en/... sets the language cookie and redirects to the plain address. */}
              <a href={`/en${path}`} className="text-fg underline">
                {t.legal.englishLink}
              </a>
            </>
          )}
        </p>
        {(lang === "ja" || lang === "zh") && <p>{t.legal.fallbackEn}</p>}
      </div>
      <div className="overflow-x-auto">{children}</div>
    </article>
  );
}
