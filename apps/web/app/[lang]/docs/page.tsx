import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import type { Locale } from "@/lib/i18n/config";
import { Muted, type DocsContent } from "./parts";
import { DocsToc } from "./toc";
import { en } from "./content/en";
import { ja } from "./content/ja";
import { ko } from "./content/ko";
import { zh } from "./content/zh";

const CONTENT: Record<Locale, DocsContent> = { en, ko, ja, zh };

export async function generateMetadata() {
  return { title: (await getT()).meta.docs, alternates: langAlternates("/docs", await getLang()) };
}

export default async function Docs() {
  const d = CONTENT[await getLang()];
  return (
    <div className="grid grid-cols-1 gap-10 pt-4 lg:grid-cols-[200px_1fr]">
      <div className="lg:sticky lg:top-[89px] lg:self-start">
        <DocsToc items={d.toc} />
      </div>

      <article className="max-w-3xl space-y-12 text-[15px] leading-7">
        <header className="space-y-2">
          <h1>
            <span className="sr-only">{d.title}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/duom-docs-white.png" alt="" width={879} height={120} className="logo-dark h-8 w-auto sm:h-10" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/duom-docs-black.png" alt="" width={879} height={120} className="logo-light hidden h-8 w-auto sm:h-10" />
          </h1>
          <Muted>{d.intro}</Muted>
        </header>
        {d.body}
      </article>
    </div>
  );
}
