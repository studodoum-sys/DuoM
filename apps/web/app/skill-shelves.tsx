import Link from "next/link";
import type { CardRow } from "@/lib/catalog";
import { fmt } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { ServerCard, ServerIcon } from "./server-card";
import { ScrollRow } from "./scroll-row";

type Props = {
  popular: CardRow[];
  makers: { id: string; name: string; icon: string | null; count: number }[];
  chips: { id: string; total: number }[];
  cats: { id: string; total: number; rows: CardRow[] }[];
};

// The plain skills tab: official makers, category chips, popular skills (two rows), then a row for each large
// category. The full list follows.
export async function SkillShelves({ popular, makers, chips, cats }: Props) {
  const t = await getT();
  const cat = (id: string) => t.categories[id as keyof typeof t.categories] ?? id;
  return (
    <div className="space-y-12">
      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">{t.catalog.shelfOfficial}</h2>
        <ScrollRow prev={t.catalog.scrollPrev} next={t.catalog.scrollNext}>
          {makers.map((m) => (
            <Link
              key={m.id}
              href={`/?type=skill&by=${encodeURIComponent(m.id)}`}
              className="press flex w-56 shrink-0 snap-start items-center gap-3 rounded-card border border-line bg-surface p-4 hover:border-muted/50"
            >
              <ServerIcon icon={m.icon} name={m.id} title={m.name} size={44} />
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold">{m.name}</span>
                <span className="block text-[13px] text-muted">{fmt(t.catalog.shelfMakerCount, { n: m.count })}</span>
              </span>
            </Link>
          ))}
        </ScrollRow>
      </section>

      <nav aria-label={t.catalog.categoryAria}>
        <ScrollRow prev={t.catalog.scrollPrev} next={t.catalog.scrollNext}>
          {chips.map((c) => (
            <Link key={c.id} href={`/?type=skill&cat=${c.id}`} className="press inline-flex h-9 shrink-0 snap-start items-center gap-1.5 rounded-full bg-surface px-3.5 text-[13px] text-fg/80 hover:text-fg">
              {cat(c.id)} <span className="text-muted">{c.total}</span>
            </Link>
          ))}
        </ScrollRow>
      </nav>

      <Shelf title={t.catalog.shelfPopular} rows={popular} phone={4} />
      {cats.map((c) => (
        <Shelf key={c.id} title={cat(c.id)} total={c.total} href={`/?type=skill&cat=${c.id}`} rows={c.rows} phone={2} />
      ))}
    </div>
  );
}

// Four across on wide screens, two on tablets; a phone shows the first `phone` cards.
function Shelf({ title, total, href, rows, phone }: { title: string; total?: number; href?: string; rows: CardRow[]; phone: 2 | 4 }) {
  if (!rows.length) return null;
  const head = (
    <>
      {title}
      {total !== undefined && <span className="rounded-full bg-surface px-2 py-0.5 text-[12px] font-medium text-muted">{total}</span>}
      {href && <span aria-hidden className="text-muted transition-transform group-hover:translate-x-0.5">→</span>}
    </>
  );
  return (
    <section className="space-y-3">
      <h2 className="text-[17px] font-semibold">
        {href ? (
          <Link href={href} className="group inline-flex items-center gap-2">
            {head}
          </Link>
        ) : (
          <span className="inline-flex items-center gap-2">{head}</span>
        )}
      </h2>
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 ${phone === 2 ? "max-sm:[&>*:nth-child(n+3)]:hidden" : "max-sm:[&>*:nth-child(n+5)]:hidden"}`}>
        {rows.map((s) => (
          <ServerCard key={s.name} s={s} sort="popular" badge={false} />
        ))}
      </div>
    </section>
  );
}
