import { connection } from "next/server";
import { isBot } from "@/lib/bot";
import { Suspense } from "react";
import { countServers, listServers } from "@/lib/catalog";
import { parseParams } from "@/lib/catalog-params";
import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { inLang } from "@/lib/translate-page";
import { CatalogControls } from "@/app/catalog-controls";
import { ServerList } from "@/app/server-list";

export async function generateMetadata() {
  return { alternates: langAlternates("/", await getLang()) };
}

export default async function Home({ searchParams }: PageProps<"/[lang]">) {
  const t = await getT();
  return (
    <div className="space-y-6 pt-4">
      {/* Banner: the wordmark (white on the dark theme, black on the light one) and what DuoM is. */}
      <section className="fade-in flex flex-col items-center gap-4 rounded-[20px] border border-line bg-surface px-6 py-10 text-center sm:py-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-wordmark-dark.png" alt="DuoM" width={480} height={115} className="logo-dark h-auto w-[200px] sm:w-[260px]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-wordmark-light.png" alt="DuoM" width={480} height={115} className="logo-light hidden h-auto w-[200px] sm:w-[260px]" />
        <h1 className="text-[15px] font-medium sm:text-[17px]">{t.catalog.heading}</h1>
        <p className="max-w-[560px] text-[13px] text-muted sm:text-[14px]">{t.meta.description}</p>
      </section>
      <Suspense fallback={<p className="text-muted">{t.common.loading}</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/[lang]">, "searchParams">) {
  const t = await getT();
  await connection(); // DB rows build Date objects: render at request time
  const params = parseParams(await searchParams);
  const [{ rows: raw, hasMore }, total, lang, bot] = await Promise.all([listServers(params, 0), countServers(params), getLang(), isBot()]);
  const rows = await inLang(raw, lang, !bot);

  return (
    <div className="space-y-6">
      <CatalogControls params={params} total={total} />
      {rows.length === 0 ? (
        <p className="rounded-card border border-line p-6 text-muted">
          {total === 0 && !params.q ? t.catalog.empty : t.catalog.noMatch}
        </p>
      ) : (
        // key: a new search starts a fresh list instead of appending to the old one
        <ServerList key={JSON.stringify(params)} params={params} initial={rows} hasMore={hasMore} />
      )}
    </div>
  );
}
