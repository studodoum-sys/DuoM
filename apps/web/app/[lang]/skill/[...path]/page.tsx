import { decodeSegment } from "@/lib/segment";
import { Suspense } from "react";
import { ItemDetail } from "@/app/item-page";
import { itemMeta } from "@/lib/catalog";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/skill/[...path]">) {
  const p = await params;
  return itemMeta(`skill/${p.path.map(decodeSegment).join("/")}`, p.lang);
}

export default async function SkillPage({ params }: PageProps<"/[lang]/skill/[...path]">) {
  const t = await getT();
  return (
    <Suspense fallback={<p className="min-h-screen pt-4 text-muted">{t.common.loading}</p>}>
      <ItemDetail name={params.then((p) => `skill/${p.path.map(decodeSegment).join("/")}`)} />
    </Suspense>
  );
}
