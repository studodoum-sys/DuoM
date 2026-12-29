import { notFound } from "next/navigation";
import { Legal } from "@/app/legal";
import { dateLong } from "@/lib/format";
import { langAlternates } from "@/lib/i18n/config";
import { getLang } from "@/lib/i18n/server";
import { OG_IMAGE } from "@/lib/site";
import { ERROR_GUIDES } from "../content";

const UPDATED = new Date("2026-12-29T00:00:00Z");

const find = async (params: PageProps<"/[lang]/errors/[slug]">["params"]) => {
  const { slug } = await params;
  const lang = await getLang();
  const guide = ERROR_GUIDES.find((g) => g.slug === slug);
  return { lang, article: guide?.[lang === "ko" ? "ko" : "en"], path: `/errors/${slug}` };
};

export function generateStaticParams() {
  return ERROR_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/errors/[slug]">) {
  const { article: a, lang, path } = await find(params);
  if (!a) return {};
  return { title: a.title, description: a.description, alternates: langAlternates(path, lang), openGraph: { title: a.title, description: a.description, images: [OG_IMAGE] } };
}

export default async function ErrorGuidePage({ params }: PageProps<"/[lang]/errors/[slug]">) {
  const { article, lang } = await find(params);
  if (!article) notFound();
  return (
    <Legal title={article.title} updated={dateLong(UPDATED, lang)}>
      {article.body}
    </Legal>
  );
}
