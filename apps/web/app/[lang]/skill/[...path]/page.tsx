import { Suspense } from "react";
import { ItemDetail } from "@/app/item-page";
import { itemMeta } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/[lang]/skill/[...path]">) {
  const p = await params;
  return itemMeta(`skill/${p.path.map(decodeURIComponent).join("/")}`, p.lang);
}

export default function SkillPage({ params }: PageProps<"/[lang]/skill/[...path]">) {
  return (
    <Suspense fallback={null}>
      <ItemDetail name={params.then((p) => `skill/${p.path.map(decodeURIComponent).join("/")}`)} />
    </Suspense>
  );
}
