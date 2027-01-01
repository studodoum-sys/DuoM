import { Suspense } from "react";
import { notFound } from "next/navigation";
import { OG_IMAGE } from "@/lib/site";
import { Legal } from "@/app/legal";
import { SignInBand } from "@/app/sign-in-band";
import { langAlternates, localePath } from "@/lib/i18n/config";
import { getLang } from "@/lib/i18n/server";
import { GUIDES } from "../content";
import { EN_GUIDES } from "../en";
import { GuideEnd } from "../end";

// Written in Korean and English, each on its own; Japanese and Chinese readers get the English text with a note (Legal).
const find = async (params: PageProps<"/[lang]/guides/[slug]">["params"]) => {
  const { slug } = await params;
  const lang = await getLang();
  const [mine, other] = lang === "ko" ? [GUIDES, EN_GUIDES] : [EN_GUIDES, GUIDES];
  const has = (list: typeof GUIDES) => list.find((g) => g.slug === slug);
  const path = `/guides/${slug}`;
  return { guide: has(mine), list: mine, alternates: has(other) ? langAlternates(path, lang) : { canonical: localePath(path, lang === "ko" ? "ko" : "en") } };
};

export function generateStaticParams() {
  return [...new Set([...GUIDES, ...EN_GUIDES].map((g) => g.slug))].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/guides/[slug]">) {
  const { guide: g, alternates } = await find(params);
  if (!g) return {};
  return { title: g.title, description: g.description, alternates, openGraph: { title: g.title, description: g.description, images: [OG_IMAGE] } };
}

export default async function GuidePage({ params }: PageProps<"/[lang]/guides/[slug]">) {
  const [{ guide: g, list }, lang] = await Promise.all([find(params), getLang()]);
  if (!g) notFound();
  return (
    <>
      <Legal title={g.title} updated={g.updated} after={<GuideEnd guide={g} list={list} />}>
        {g.body}
      </Legal>
      <Suspense fallback={null}>
        <SignInBand next={localePath(`/guides/${g.slug}`, lang)} />
      </Suspense>
    </>
  );
}
