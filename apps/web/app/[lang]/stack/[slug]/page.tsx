import { decodeSegment } from "@/lib/segment";
import { Suspense } from "react";
import { ItemDetail } from "@/app/item-page";
import { itemMeta } from "@/lib/catalog";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/stack/[slug]">) {
  const p = await params;
  return itemMeta(`stack/${decodeSegment(p.slug)}`, p.lang);
}

export default async function StackPage({ params }: PageProps<"/[lang]/stack/[slug]">) {
  const t = await getT();
  return (
    <Suspense fallback={<p className="min-h-screen pt-4 text-muted">{t.common.loading}</p>}>
      <ItemDetail name={params.then((p) => `stack/${decodeSegment(p.slug)}`)} />
    </Suspense>
  );
}
