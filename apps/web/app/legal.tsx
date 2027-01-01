import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { DocsToc } from "@/app/[lang]/docs/toc";

const text = (n: ReactNode): string => (typeof n === "string" || typeof n === "number" ? String(n) : Array.isArray(n) ? n.map(text).join("") : "");

// Shared layout for the Terms and Privacy pages, laid out like the docs: section list on the left, text on the right.
// The list is built from the body's <h2>s, which get ids here.
// Korean and English are written out; Japanese and Chinese show the English text with a note until translated.
// after: what follows the text, in the same column and without its styles.
export async function Legal({ title, updated, children, after }: { title: string; updated: string; path?: string; children: ReactNode; after?: ReactNode }) {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const toc: [string, string][] = [];
  const body = Children.map(isValidElement<{ children: ReactNode }>(children) ? children.props.children : children, (el) => {
    if (!isValidElement<{ children: ReactNode; id?: string; className?: string }>(el) || el.type !== "h2") return el;
    const id = `s${toc.length + 1}`;
    toc.push([id, text(el.props.children)]);
    return cloneElement(el, { id, className: "scroll-mt-16 lg:scroll-mt-6" });
  });
  return (
    <div className="flex flex-col gap-10 pt-4 lg:grid lg:grid-cols-[220px_1fr]">
      <div className="contents lg:block lg:sticky lg:top-[89px] lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto">{toc.length > 0 && <DocsToc items={toc} />}</div>
      <article className="max-w-3xl space-y-4 text-pretty text-[15px] leading-7 [&_h2]:pt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:pt-2 [&_h3]:text-[15px] [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ol>li]:list-decimal [&_li]:text-muted [&_li+li]:mt-1.5 [&_p]:text-muted [&_strong]:text-fg [&_code]:rounded [&_code]:bg-surface [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-fg [&_table]:w-full [&_table]:border-collapse [&_table]:text-[13px] [&_td]:border [&_td]:border-line [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_td]:text-muted [&_th]:border [&_th]:border-line [&_th]:bg-surface [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-medium">
        <header className="space-y-2">
          <h1 className="page-title">{title}</h1>
          <p className="text-[13px]">{fmt(t.legal.updated, { date: updated })}</p>
        </header>
        {(lang === "ja" || lang === "zh") && (
          <p className="rounded-card bg-surface px-4 py-3 text-[13px]">
            {t.legal.fallbackEn}
          </p>
        )}
        <div className="space-y-4 overflow-x-auto">{body}</div>
      </article>
      {after}
    </div>
  );
}
