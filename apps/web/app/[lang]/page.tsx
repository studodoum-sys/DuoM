import Link from "next/link";
import { connection } from "next/server";
import { isBot } from "@/lib/bot";
import { Suspense } from "react";
import { countServers, getItems, listServers, skillRows } from "@/lib/catalog";
import { pickShelves } from "@/lib/skill-shelves";
import { SkillShelves } from "@/app/skill-shelves";
import { listHref, parseParams } from "@/lib/catalog-params";
import { STACKS } from "@/lib/content/stacks";
import { StarterCard } from "@/app/starter-card";
import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { inLang } from "@/lib/translate-page";
import { CatalogControls } from "@/app/catalog-controls";
import { ServerList } from "@/app/server-list";
import { Tour } from "@/app/tour";
import { getSession } from "@/lib/auth";

export async function generateMetadata() {
  return { alternates: langAlternates("/", await getLang()) };
}

export default async function Home({ searchParams }: PageProps<"/[lang]">) {
  const t = await getT();
  return (
    <div className="space-y-6 pt-4">
      <h1 className="sr-only">{t.catalog.heading}</h1>
      <Suspense fallback={<p className="text-muted">{t.common.loading}</p>}>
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
  const rows = await inLang(raw, lang, !bot);
  const starter = listHref(params) === "/?" ? await starterItems() : null; // the plain home page only, not after a search or filter
  const shelves = listHref(params) === "/?type=skill" ? await skillShelves(lang, !bot) : null; // the plain skills tab only

  return (
    <div className="space-y-6">
      {starter && <StarterCard {...starter} />}
      <CatalogControls params={params} total={total} />
      {shelves && <SkillShelves {...shelves} />}
      {params.by && (
        <p className="text-[13px] text-muted">
          {t.catalog.shelfBy} <b className="text-fg">{params.by}</b> ·{" "}
          <Link href={listHref({ ...params, by: "" })} className="underline hover:text-fg">
            {t.catalog.shelfByClear}
          </Link>
        </p>
      )}
      {shelves && <h2 className="text-[15px] font-semibold">{t.catalog.shelfAll}</h2>}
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

async function skillShelves(lang: string, translate: boolean) {
  const picked = pickShelves(await skillRows());
  const shown = [...picked.popular, ...picked.cats.flatMap((c) => c.rows)];
  const byName = new Map((await inLang(shown, lang, translate)).map((r) => [r.name, r]));
  const tr = (rows: typeof shown) => rows.map((r) => byName.get(r.name) ?? r);
  return { ...picked, popular: tr(picked.popular), cats: picked.cats.map((c) => ({ ...c, rows: tr(c.rows) })) };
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
