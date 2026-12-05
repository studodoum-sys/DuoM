import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { DocsToc } from "@/app/[lang]/docs/toc";

const text = (n: ReactNode): string => (typeof n === "string" || typeof n === "number" ? String(n) : Array.isArray(n) ? n.map(text).join("") : "");

// Shared layout for the Terms and Privacy pages, laid out like the docs: section list on the left, text on the right.
// The list is built from the body's <h2>s, which get ids here. Drafts: every blank the operator must fill is written [[채울 것: …]].
// Korean and English are written out; Japanese and Chinese show the English text with a note until translated.
export async function Legal({ title, updated, path, children }: { title: string; updated: string; path: string; children: ReactNode }) {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const toc: [string, string][] = [];
  const body = Children.map(isValidElement<{ children: ReactNode }>(children) ? children.props.children : children, (el) => {
    if (!isValidElement<{ children: ReactNode; id?: string; className?: string }>(el) || el.type !== "h2") return el;
    const id = `s${toc.length + 1}`;
    toc.push([id, text(el.props.children)]);
    return cloneElement(el, { id, className: "scroll-mt-16 lg:scroll-mt-6" });
  });
  return (
    <div className="grid gap-10 pt-4 lg:grid-cols-[220px_1fr]">
      <div className="lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto">{toc.length > 0 && <DocsToc items={toc} />}</div>
      <article className="max-w-3xl space-y-4 text-[15px] leading-7 [&_h2]:pt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:pt-2 [&_h3]:text-[15px] [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li]:text-muted [&_li+li]:mt-1.5 [&_p]:text-muted [&_strong]:text-fg [&_code]:rounded [&_code]:bg-surface [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-fg [&_table]:w-full [&_table]:border-collapse [&_table]:text-[13px] [&_td]:border [&_td]:border-line [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_td]:text-muted [&_th]:border [&_th]:border-line [&_th]:bg-surface [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-medium">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="text-[13px]">{fmt(t.legal.updated, { date: updated })}</p>
        </header>
        <div className="space-y-1 rounded-card border border-line bg-surface px-4 py-3 text-[13px]">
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
        <div className="overflow-x-auto">{body}</div>
      </article>
    </div>
  );
}
