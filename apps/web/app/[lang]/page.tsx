import Link from "@/app/lang-link";
import { connection } from "next/server";
import { isBot } from "@/lib/bot";
import { Suspense } from "react";
import { countServers, listServers, skillPeeks, skillShelves } from "@/lib/catalog";
import { SkillShelves } from "@/app/skill-shelves";
import { isLanding, listHref, parseParams } from "@/lib/catalog-params";
import { Landing } from "@/app/home";
import type { Dict } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { inLang } from "@/lib/translate-page";
import { CatalogControls } from "@/app/catalog-controls";
import { ServerList } from "@/app/server-list";
import { SignInBand } from "@/app/sign-in-band";
import { CatalogSkeleton } from "@/app/catalog-skeleton";
import { spreadOwners } from "@/lib/spread-owners";
import { Tour } from "@/app/tour";
import { getSession } from "@/lib/auth";
import { OG_IMAGE } from "@/lib/site";

// Each tab is its own page to a search engine. A filter or search points at its tab, so the copies don't compete.
export async function generateMetadata({ searchParams }: PageProps<"/[lang]">) {
  const [sp, lang, t] = await Promise.all([searchParams, getLang(), getT()]);
  if (isLanding(Object.keys(sp))) {
    const { title, description } = t.meta;
    return { title: { absolute: title }, description, openGraph: { title, description, images: [OG_IMAGE] }, alternates: langAlternates("/", lang) };
  }
  const { type } = parseParams(sp);
  if (type !== "mcp" && type !== "skill" && type !== "stack" && type !== "rule") return { alternates: { canonical: "/" } };
  const { description, ...tab } = t.meta.tabs[type];
  const title = `${tab.title} · DuoM`; // the layout adds the name only to pages below this one
  return { title, description, openGraph: { title, description, images: [OG_IMAGE] }, alternates: langAlternates(`/?type=${type}`, lang) };
}

export default async function Home({ searchParams }: PageProps<"/[lang]">) {
  const t = await getT();
  return (
    <div className="space-y-6 pt-4">
      <Suspense fallback={<CatalogSkeleton label={t.common.loading} />}>
        <LandingOrList searchParams={searchParams} />
      </Suspense>
      {/* Plain text as the fallback so it is in the first HTML: Google's OAuth brand review reads the home page for the app's purpose. */}
      <Suspense fallback={<About t={t} />}>
        <HomeAbout searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

// Under the home page only: below a list it read as one more search result.
async function HomeAbout({ searchParams }: Pick<PageProps<"/[lang]">, "searchParams">) {
  return isLanding(Object.keys(await searchParams)) ? <About t={await getT()} /> : null;
}

function About({ t }: { t: Dict }) {
  return (
    <section className="max-w-3xl space-y-2 border-t border-line pt-8 text-[14px] leading-relaxed text-muted">
      <h2 className="text-[15px] font-semibold text-fg">{t.catalog.aboutTitle}</h2>
      <p>{t.catalog.about}</p>
      <p>
        {t.catalog.aboutSignIn}{" "}
        <Link href="/privacy" className="underline hover:text-fg">
          {t.catalog.aboutPrivacy}
        </Link>
      </p>
    </section>
  );
}

async function LandingOrList({ searchParams }: Pick<PageProps<"/[lang]">, "searchParams">) {
  const sp = await searchParams;
  if (isLanding(Object.keys(sp))) return <Landing />;
  return (
    <>
      <Results searchParams={searchParams} />
      <Suspense fallback={null}>
        <SignInBand next={listHref(parseParams(sp))} />
      </Suspense>
      <Suspense fallback={null}>
        <FirstVisit />
      </Suspense>
    </>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/[lang]">, "searchParams">) {
  const t = await getT();
  await connection(); // DB rows build Date objects: render at request time
  const params = parseParams(await searchParams);
  const [{ rows: raw, hasMore }, total, lang, bot] = await Promise.all([listServers(params, 0, true), countServers(params), getLang(), isBot()]);
  const plain = listHref(params) === "/?type=mcp"; // the plain MCP tab only, not after a search or filter
  const rows = plain ? spreadOwners(await inLang(raw, lang, !bot)) : await inLang(raw, lang, !bot);
  const shelves = listHref(params) === "/?type=skill" ? await shelvesIn(lang, !bot) : null; // the plain skills tab only

  const skills = params.type === "skill" ? await skillShelves() : null;

  return (
    <div className="space-y-6">
      <CatalogControls params={params} total={total} shelves={!!shelves} makers={skills?.makers} cats={skills?.chips.map((c) => c.id)} />
      {shelves && <SkillShelves {...shelves} />}
      {shelves && <h2 className="text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]">{t.catalog.shelfAll}</h2>}
      {rows.length === 0 ? (
        <p className="rounded-card border border-line p-6 text-muted">
          {total === 0 && !params.q ? t.catalog.empty : t.catalog.noMatch}
        </p>
      ) : (
        // key: a new search starts a fresh list instead of appending to the old one
        <ServerList key={JSON.stringify(params)} params={params} initial={rows} hasMore={hasMore} skip={shelves ? [...shelves.popular, ...shelves.cats.flatMap((c) => c.rows)].map((r) => r.name) : undefined} />
      )}
    </div>
  );
}

async function shelvesIn(lang: string, translate: boolean) {
  const picked = await skillShelves();
  const shown = [...picked.popular, ...picked.cats.flatMap((c) => c.rows)];
  const [local, peeks] = await Promise.all([inLang(shown, lang, translate), skillPeeks(picked.popular.map((r) => r.name), lang)]);
  const byName = new Map(local.map((r) => [r.name, r]));
  const tr = (rows: typeof shown) => rows.map((r) => byName.get(r.name) ?? r);
  return { ...picked, peeks, popular: tr(picked.popular), cats: picked.cats.map((c) => ({ ...c, rows: tr(c.rows) })) };
}

// The tour, once per account: on the first catalog page a new account opens (its steps point at the list).
async function FirstVisit() {
  const session = await getSession();
  return session && !(session.user as { onboardedAt?: Date | null }).onboardedAt ? <Tour /> : null;
}
