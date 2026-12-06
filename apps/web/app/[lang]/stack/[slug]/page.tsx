import { Suspense } from "react";
import { ItemDetail } from "@/app/item-page";
import { itemMeta } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/[lang]/stack/[slug]">) {
  const p = await params;
  return itemMeta(`stack/${decodeURIComponent(p.slug)}`, p.lang);
}

export default function StackPage({ params }: PageProps<"/[lang]/stack/[slug]">) {
  return (
    <Suspense fallback={null}>
      <ItemDetail name={params.then((p) => `stack/${decodeURIComponent(p.slug)}`)} />
    </Suspense>
  );
}
