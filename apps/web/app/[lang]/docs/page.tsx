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
  const t = await getT();
  return (
    <div className="flex flex-col gap-10 pt-4 lg:grid lg:grid-cols-[200px_1fr]">
      <div className="contents lg:block lg:sticky lg:top-[89px] lg:self-start">
        <DocsToc items={d.toc} />
      </div>

      <article className="max-w-3xl space-y-12 text-[15px] leading-7">
        <header className="space-y-2">
          <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.04em] sm:text-[40px]">{t.nav.docs}</h1>
          <Muted>{d.intro}</Muted>
        </header>
        {d.body}
      </article>
    </div>
  );
}
