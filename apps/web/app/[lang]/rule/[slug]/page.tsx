import { decodeSegment } from "@/lib/segment";
import { Suspense } from "react";
import { ItemDetail } from "@/app/item-page";
import { itemMeta } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/[lang]/rule/[slug]">) {
  const p = await params;
  return itemMeta(`rule/${decodeSegment(p.slug)}`, p.lang);
}

export default function RulePage({ params }: PageProps<"/[lang]/rule/[slug]">) {
  return (
    <Suspense fallback={null}>
      <ItemDetail name={params.then((p) => `rule/${decodeSegment(p.slug)}`)} />
    </Suspense>
  );
}
