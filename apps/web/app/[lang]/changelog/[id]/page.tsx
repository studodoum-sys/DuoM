import Link from "next/link";
import { notFound } from "next/navigation";
import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { CHANGELOG } from "@/lib/changelog";
import { Code } from "@/app/code";
import { Icon } from "@/app/material-icon";

export function generateStaticParams() {
  return CHANGELOG.map((e) => ({ id: e.id }));
}

const find = (id: string) => CHANGELOG.findIndex((e) => e.id === id);

export async function generateMetadata({ params }: PageProps<"/[lang]/changelog/[id]">) {
  const { id } = await params;
  const e = CHANGELOG[find(id)];
  if (!e) return {};
  const lang = await getLang();
  const d = e.doc[lang];
  return {
    title: d.title,
    description: d.summary,
    alternates: langAlternates(`/changelog/${id}`, lang),
    ...(e.image ? { openGraph: { title: d.title, description: d.summary, images: [e.image] } } : {}),
  };
}

// One change as a short document: when and where, what it is in a line, a picture where there is something to see,
// then what changed, how to try it, why, and where to go next. Newer and older entries at the end.
export default async function ChangelogEntry({ params }: PageProps<"/[lang]/changelog/[id]">) {
  const { id } = await params;
  const i = find(id);
  if (i < 0) notFound();
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const c = t.changelog;
  const e = CHANGELOG[i];
  const d = e.doc[lang];
  const newer = CHANGELOG[i - 1];
  const older = CHANGELOG[i + 1];
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${e.date}T00:00:00Z`));
  const h2 = "text-[20px] font-semibold tracking-[-0.01em]";

  return (
    <article className="mx-auto max-w-[760px] pb-20 pt-6 sm:pt-10">
      <Link href="/changelog" className="inline-flex items-center gap-1 rounded-full py-1 pr-2 text-[13px] text-muted transition-colors hover:text-fg">
        <Icon name="arrowBack" size={16} />
        {c.back}
      </Link>

      <header className="mt-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-muted">
          <time dateTime={e.date} className="tabular-nums">
            {date}
          </time>
          <ul className="flex flex-wrap gap-1.5">
            {e.areas.map((a) => (
              <li key={a}>
                <Link href={`/changelog?area=${a}`} className="rounded-full border border-line px-2.5 py-0.5 text-[12px] transition-colors hover:border-muted hover:text-fg">
                  {c.areas[a]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <h1 className="mt-4 text-balance text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">{d.title}</h1>
        <p className="mt-4 text-pretty text-[17px] leading-relaxed text-muted sm:text-[18px]">{d.summary}</p>
      </header>

      {e.image && (
        <figure className="mt-10 overflow-hidden rounded-card border border-line bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={e.image} alt={d.title} width={1440} height={800} className="block h-auto w-full" />
        </figure>
      )}

      <section className="mt-12">
        <h2 className={h2}>{c.whatChanged}</h2>
        <ul className="mt-4 space-y-3 text-[15px] leading-relaxed">
          {d.changes.map((x) => (
            <li key={x} className="flex gap-3">
              <span aria-hidden className="mt-[0.65em] size-1.5 shrink-0 rounded-full bg-fg/60" />
              <span>{x}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className={h2}>{c.tryIt}</h2>
        <ol className="mt-4 space-y-5">
          {d.steps.map((s, n) => (
            <li key={s.text} className="flex gap-3">
              {/* Numbered only when there is more than one step: a single step is not a sequence. */}
              {d.steps.length > 1 && (
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-[12px] font-semibold tabular-nums">
                  {n + 1}
                </span>
              )}
              <div className="min-w-0 flex-1 space-y-3 pt-0.5 text-[15px] leading-relaxed">
                <p>{s.text}</p>
                {s.code && <Code text={s.code} />}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <h2 className={h2}>{c.why}</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">{d.why}</p>
      </section>

      {d.links.length > 0 && (
        <section className="mt-12">
          <h2 className={h2}>{c.related}</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {d.links.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="press inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-[14px] font-medium transition-colors hover:border-fg">
                  {label}
                  <Icon name="arrowForward" size={16} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
        {newer ? (
          <Link href={`/changelog/${newer.id}`} className="group rounded-card border border-line p-4 transition-colors hover:border-muted">
            <span className="flex items-center gap-1 text-[12px] text-muted">
              <Icon name="arrowBack" size={14} />
              {c.newer}
            </span>
            <span className="mt-1.5 block text-[15px] font-semibold leading-snug group-hover:underline">{newer.doc[lang].title}</span>
          </Link>
        ) : (
          <span className="hidden sm:block" />
        )}
        {older && (
          <Link href={`/changelog/${older.id}`} className="group rounded-card border border-line p-4 text-right transition-colors hover:border-muted">
            <span className="flex items-center justify-end gap-1 text-[12px] text-muted">
              {c.older}
              <Icon name="arrowForward" size={14} />
            </span>
            <span className="mt-1.5 block text-[15px] font-semibold leading-snug group-hover:underline">{older.doc[lang].title}</span>
          </Link>
        )}
      </nav>
    </article>
  );
}
