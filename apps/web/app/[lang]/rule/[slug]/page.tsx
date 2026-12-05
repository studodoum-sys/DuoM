import { Suspense } from "react";
import { ItemDetail } from "@/app/item-page";

export default function RulePage({ params }: PageProps<"/[lang]/rule/[slug]">) {
  return (
    <Suspense fallback={null}>
      <ItemDetail name={params.then((p) => `rule/${decodeURIComponent(p.slug)}`)} />
    </Suspense>
  );
}
