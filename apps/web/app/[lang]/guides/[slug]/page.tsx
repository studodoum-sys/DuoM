import { notFound } from "next/navigation";
import { OG_IMAGE } from "@/lib/site";
import { Legal } from "@/app/legal";
import { GUIDES } from "../content";

// Korean only: other languages get a 404 instead of a Korean page at their address.
const find = async (params: PageProps<"/[lang]/guides/[slug]">["params"]) => {
  const p = await params;
  return p.lang === "ko" ? GUIDES.find((g) => g.slug === p.slug) : undefined;
};

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/guides/[slug]">) {
  const g = await find(params);
  if (!g) return {};
  return { title: g.title, description: g.description, alternates: { canonical: `/ko/guides/${g.slug}` }, openGraph: { title: g.title, description: g.description, images: [OG_IMAGE] } };
}

export default async function GuidePage({ params }: PageProps<"/[lang]/guides/[slug]">) {
  const g = await find(params);
  if (!g) notFound();
  return (
    <Legal title={g.title} updated={g.updated}>
      {g.body}
    </Legal>
  );
}
