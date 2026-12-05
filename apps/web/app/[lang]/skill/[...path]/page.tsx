import { Suspense } from "react";
import { ItemDetail } from "@/app/item-page";

export default function SkillPage({ params }: PageProps<"/[lang]/skill/[...path]">) {
  return (
    <Suspense fallback={null}>
      <ItemDetail name={params.then((p) => `skill/${p.path.map(decodeURIComponent).join("/")}`)} />
    </Suspense>
  );
}
