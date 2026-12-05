import { Suspense } from "react";
import { ItemDetail } from "@/app/item-page";

export default function StackPage({ params }: PageProps<"/[lang]/stack/[slug]">) {
  return (
    <Suspense fallback={null}>
      <ItemDetail name={params.then((p) => `stack/${decodeURIComponent(p.slug)}`)} />
    </Suspense>
  );
}
