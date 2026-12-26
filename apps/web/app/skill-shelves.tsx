import Link from "@/app/lang-link";
import { byline } from "@/lib/byline";
import type { CardRow } from "@/lib/catalog";
import { itemHref } from "@/lib/catalog-params";
import { compact } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import type { PeekLine } from "@/lib/skill-peek";
import { plainSummary } from "@/lib/skill-text";
import { BundleButton } from "./bundle-button";
import { Icon } from "./material-icon";
import { Official } from "./official";
import { ScrollRow } from "./scroll-row";
import { ServerIcon } from "./server-card";
import { SponsorBand } from "./sponsor-band";

type Props = {
  popular: CardRow[];
  peeks: Record<string, PeekLine[]>;
  makers: { id: string; name: string; icon: string | null; count: number }[];
  cats: { id: string; total: number; rows: CardRow[] }[];
};
// Some skills are a line or two long: their sheet also gets the name and the description from the same file.
const sheet = (s: CardRow, lines: PeekLine[] = []): PeekLine[] => [
  ...(lines[0]?.kind === "head" ? [] : [{ kind: "head" as const, text: s.title }]),
  ...(lines.length < 3 && s.description ? [{ kind: "text" as const, text: plainSummary(s.description) }] : []),
  ...lines,
];
const h2 = "text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]";

// The plain skills tab: popular skills with the first lines of their own file, official makers, then the top of each
// large category. The full list follows.
export async function SkillShelves({ popular, peeks, makers, cats }: Props) {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const cat = (id: string) => t.categories[id as keyof typeof t.categories] ?? id;
  const installs = (s: CardRow) => (s.installs == null ? "" : fmt(t.card.installsShort, { n: compact(s.installs, lang) }));
  return (
    <div className="space-y-16 pb-10 pt-2 sm:space-y-20">
      <section className="space-y-6">
        <h2 className={h2}>{t.catalog.shelfPopular}</h2>
        <ul className="gap-x-5 gap-y-10 max-sm:-mx-6 max-sm:flex max-sm:snap-x max-sm:scroll-px-6 max-sm:overflow-x-auto max-sm:px-6 max-sm:[scrollbar-width:none] sm:grid sm:grid-cols-2 lg:grid-cols-3">
          {popular.map((s) => (
            <li key={s.name} data-tour="card" className="group relative min-w-0 max-sm:w-[82vw] max-sm:shrink-0 max-sm:snap-start">
              {/* Skills have no pictures of their own: the file is the picture, lit by its maker's icon. */}
              <div aria-hidden className="moves relative h-[280px] overflow-hidden rounded-[24px] bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element -- our own icon files */}
                {s.icon && <img src={s.icon} alt="" loading="lazy" className="absolute inset-0 size-full scale-150 object-cover opacity-40 blur-3xl transition-opacity duration-700 ease-soft group-hover:opacity-70 in-data-[theme=light]:opacity-15 in-data-[theme=light]:group-hover:opacity-30" />}
                <div className="absolute inset-x-6 -bottom-5 top-8 overflow-hidden rounded-t-[14px] bg-bg px-5 pt-4 shadow-[0_12px_40px_rgb(0_0_0/0.35)] in-data-[theme=light]:shadow-[0_8px_30px_rgb(0_0_0/0.1)] transition-transform duration-700 ease-soft group-hover:-translate-y-4">
                  <p className="border-b border-line pb-3 font-mono text-[12px] text-muted">SKILL.md</p>
                  <div className="fade-down h-full space-y-2 pt-4 text-[13px] leading-[1.6] text-muted">
                    {sheet(s, peeks[s.name]).map((l, i) => (
                      <p key={i} className={l.kind === "head" ? `text-balance font-semibold leading-snug text-fg ${i ? "pt-1 text-[14px]" : "text-[17px] tracking-[-0.02em]"}` : l.kind === "item" ? "relative pl-4 before:absolute before:left-0.5 before:top-[0.7em] before:size-1 before:rounded-full before:bg-muted" : ""}>
                        {l.text}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 pt-4">
                <ServerIcon icon={s.icon} name={s.name} title={s.title} size={44} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[17px] font-semibold tracking-[-0.015em]">
                    <Link href={itemHref(s.name, s.type)} className="after:absolute after:inset-0 after:rounded-[24px]">
                      {s.title}
                    </Link>
                  </h3>
                  <p className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted">
                    <span className="truncate">{byline(t, s)}</span>
                    {s.featured && <Official t={t} className="text-fg/85" />}
                  </p>
                </div>
                <span title={t.card.installsTip} className="shrink-0 text-[13px] tabular-nums text-muted">
                  {installs(s)}
                </span>
                <BundleButton small item={{ name: s.name, title: s.title, type: s.type, level: s.signalLevel }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-6">
        <h2 className={h2}>{t.catalog.shelfOfficial}</h2>
        <ScrollRow prev={t.catalog.scrollPrev} next={t.catalog.scrollNext}>
          {makers.map((m) => (
            <Link key={m.id} href={`/?type=skill&by=${encodeURIComponent(m.id)}`} className="press group w-[104px] shrink-0 snap-start text-center">
              <span className="grid h-[88px] place-items-center rounded-[20px] group-hover:bg-surface">
                <ServerIcon icon={m.icon} name={m.id} title={m.name} size={64} />
              </span>
              <span className="mt-1.5 block truncate text-[14px] font-medium">{m.name}</span>
              <span className="block text-[12px] text-muted">{fmt(t.catalog.shelfMakerCount, { n: m.count })}</span>
            </Link>
          ))}
        </ScrollRow>
      </section>

      <section className="space-y-6">
        <h2 className={h2}>{t.catalog.shelfCats}</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cats.map((c) => (
            <div key={c.id} className="min-w-0 rounded-[24px] bg-surface px-4 pb-4 pt-6">
              <h3>
                <Link href={`/?type=skill&cat=${c.id}`} className="group flex items-baseline justify-between gap-3 px-2">
                  <span className="truncate text-[19px] font-semibold tracking-[-0.02em]">{cat(c.id)}</span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 self-center text-[13px] text-muted group-hover:text-fg">
                    {fmt(t.catalog.shelfMakerCount, { n: c.total })}
                    <Icon name="chevronRight" size={16} />
                  </span>
                </Link>
              </h3>
              <ul className="mt-3">
                {c.rows.map((s) => (
                  <li key={s.name}>
                    <Link href={itemHref(s.name, s.type)} className="flex items-center gap-3 rounded-card px-2 py-2.5 hover:bg-line">
                      <ServerIcon icon={s.icon} name={s.name} title={s.title} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">{s.title}</span>
                        <span className="block truncate text-[13px] text-muted">{plainSummary(s.description)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <SponsorBand />
    </div>
  );
}
