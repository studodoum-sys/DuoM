import Link from "next/link";
import { connection } from "next/server";
import { isBot } from "@/lib/bot";
import { Suspense } from "react";
import { countServers, getItems, listServers, skillRows } from "@/lib/catalog";
import { pickShelves } from "@/lib/skill-shelves";
import { SkillShelves } from "@/app/skill-shelves";
import { itemHref, listHref, parseParams } from "@/lib/catalog-params";
import { STACKS } from "@/lib/content/stacks";
import { CopyButton } from "@/app/code";
import { duomAdd } from "@/lib/item-install";
import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { inLang } from "@/lib/translate-page";
import { CatalogControls } from "@/app/catalog-controls";
import { ServerList } from "@/app/server-list";
import { CatalogSkeleton } from "@/app/catalog-skeleton";
import { spreadOwners } from "@/lib/spread-owners";
import { Tour } from "@/app/tour";
import { getSession } from "@/lib/auth";
import { OG_IMAGE } from "@/lib/site";

// Each tab is its own page to a search engine. A filter or search points at its tab, so the copies don't compete.
export async function generateMetadata({ searchParams }: PageProps<"/[lang]">) {
  const [{ type }, lang, t] = await Promise.all([searchParams.then(parseParams), getLang(), getT()]);
  if (type !== "skill" && type !== "stack" && type !== "rule") return { alternates: langAlternates("/", lang) };
  const { description, ...tab } = t.meta.tabs[type];
  const title = `${tab.title} · DuoM`; // the layout adds the name only to pages below this one
  return { title, description, openGraph: { title, description, images: [OG_IMAGE] }, alternates: langAlternates(`/?type=${type}`, lang) };
}

export default async function Home({ searchParams }: PageProps<"/[lang]">) {
  const t = await getT();
  return (
    <div className="space-y-6 pt-4">
      <h1 className="sr-only">{t.catalog.heading}</h1>
      <Suspense fallback={<CatalogSkeleton label={t.common.loading} />}>
        <Results searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <FirstVisit />
      </Suspense>
      {/* Plain text outside Suspense so it is in the first HTML: Google's OAuth brand review reads the home page for the app's purpose. */}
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
    </div>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/[lang]">, "searchParams">) {
  const t = await getT();
  await connection(); // DB rows build Date objects: render at request time
  const params = parseParams(await searchParams);
  const [{ rows: raw, hasMore }, total, lang, bot] = await Promise.all([listServers(params, 0), countServers(params), getLang(), isBot()]);
  const home = listHref(params) === "/?"; // the plain home page only, not after a search or filter
  const rows = home ? spreadOwners(await inLang(raw, lang, !bot)) : await inLang(raw, lang, !bot);
  const starter = home ? await starterItems() : null;
  const shelves = listHref(params) === "/?type=skill" ? await skillShelves(lang, !bot) : null; // the plain skills tab only

  return (
    <div className="space-y-6">
      {home && (
        <div className="rise mx-auto max-w-4xl pt-4 text-center sm:pt-10">
          <h2 className="font-display text-balance text-[30px] font-semibold leading-[1.15] tracking-[-0.035em] sm:text-[42px]">{t.catalog.heroTitle}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-muted sm:text-[17px]">{t.catalog.heroSub}</p>
        </div>
      )}
      <CatalogControls hero={home} starter={starter ? <StarterLine name={starter.name} title={t.starter.title} more={t.starter.more} /> : undefined} params={params} total={total} shelves={!!shelves} makers={params.type === "skill" ? pickShelves(await skillRows()).makers : undefined} />
      {shelves && <SkillShelves {...shelves} />}
      {shelves && <h2 className="text-[15px] font-semibold">{t.catalog.shelfAll}</h2>}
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

async function skillShelves(lang: string, translate: boolean) {
  const picked = pickShelves(await skillRows());
  const shown = [...picked.popular, ...picked.cats.flatMap((c) => c.rows)];
  const byName = new Map((await inLang(shown, lang, translate)).map((r) => [r.name, r]));
  const tr = (rows: typeof shown) => rows.map((r) => byName.get(r.name) ?? r);
  return { ...picked, popular: tr(picked.popular), cats: picked.cats.map((c) => ({ ...c, rows: tr(c.rows) })) };
}

// The starter stack in one line under the home search: what it is, its install command, and a link to its page.
function StarterLine({ name, title, more }: { name: string; title: string; more: string }) {
  const cmd = duomAdd(name);
  return (
    // Phones: the line and its link on top, the command under them. From sm up: one line.
    <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13px] text-muted">
      <span>{title}</span>
      <span className="order-last flex basis-full justify-center sm:order-none sm:basis-auto">
        <span className="flex items-center gap-1 rounded-full bg-surface py-1 pl-3 pr-1">
          <code className="font-mono text-[12px] text-fg">{cmd}</code>
          <CopyButton text={cmd} />
        </span>
      </span>
      <Link href={itemHref(name, "stack")} className="font-medium text-fg hover:underline">
        {more}
      </Link>
    </div>
  );
}

const STARTER = STACKS.find((s) => s.id === "starter")!;
async function starterItems() {
  const found = await getItems(["stack/starter", ...STARTER.members]);
  if (!found.has("stack/starter")) return null; // content not seeded yet
  const pick = (names: string[]) => names.flatMap((n) => (found.get(n) ? [found.get(n)!] : [])).map((r) => ({ name: r.name, title: r.title, icon: r.icon, type: r.type }));
  return { name: "stack/starter", members: pick(STARTER.members) };
}

// The tour, once per account: right after signing up or the first sign-in with Google or GitHub.
async function FirstVisit() {
  const session = await getSession();
  return session && !(session.user as { onboardedAt?: Date | null }).onboardedAt ? <Tour /> : null;
}
