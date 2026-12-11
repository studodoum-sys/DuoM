import { Suspense } from "react";
import { connection } from "next/server";
import { getItems } from "@/lib/catalog";
import { getT } from "@/lib/i18n/server";
import { BundleView } from "@/app/bundle-view";
import { BUNDLE_MAX } from "@/lib/bundle";

export async function generateMetadata() {
  // Every combination of items is its own URL: keep them out of search results.
  return { title: (await getT()).bundle.title, robots: { index: false } };
}

export default async function BundlePage({ searchParams }: PageProps<"/[lang]/bundle">) {
  const t = await getT();
  return (
    <div className="space-y-6 pt-4 pb-10">
      <header className="max-w-3xl space-y-2">
        <h1 className="text-3xl font-semibold tracking-[-0.02em]">{t.bundle.title}</h1>
        <p className="text-[15px] leading-7 text-muted">{t.bundle.lead}</p>
      </header>
      <Suspense fallback={<p className="text-muted">{t.common.loading}</p>}>
        <Bundle searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Bundle({ searchParams }: Pick<PageProps<"/[lang]/bundle">, "searchParams">) {
  await connection();
  const raw = (await searchParams).items;
  const names = [...new Set((typeof raw === "string" ? raw : "").split(",").map((s) => s.trim()))]
    .filter((s) => s && s.length <= 300)
    .slice(0, BUNDLE_MAX);
  const found = await getItems(names);
  const rows = names
    .map((n) => found.get(n))
    .filter((r) => r?.status === "active")
    .map((r) => ({ name: r!.name, title: r!.title, type: r!.type, icon: r!.icon, signalCount: r!.signalCount, signalLevel: r!.signalLevel, kinds: r!.kinds }));
  const missing = names.filter((n) => !rows.some((r) => r.name === n));
  return <BundleView names={names} rows={rows} missing={missing} />;
}
