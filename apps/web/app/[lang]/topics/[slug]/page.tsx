import Link from "@/app/lang-link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BundleButton } from "@/app/bundle-button";
import { Icon } from "@/app/material-icon";
import { ServerIcon, SignalBadge } from "@/app/server-card";
import { Split } from "@/app/split";
import { isBot } from "@/lib/bot";
import { itemPath, topicServers } from "@/lib/catalog";
import { compact, num } from "@/lib/format";
import { fmt, langAlternates, type Locale } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { koName } from "@/lib/ko-names";
import { type Topic, TOPICS, topicLabel } from "@/lib/topics";
import { inLang } from "@/lib/translate-page";

export function generateStaticParams() {
  return TOPICS.map((t) => ({ slug: t.slug }));
}

// "피그마(Figma)" in Korean: people search in either writing.
const heading = (topic: Topic, lang: Locale) => {
  const label = topicLabel(topic, lang);
  const ko = lang === "ko" && koName(topic.slug, label);
  return ko ? `${ko}(${label})` : label;
};

const find = (slug: string) => TOPICS.find((t) => t.slug === slug);

export async function generateMetadata({ params }: PageProps<"/[lang]/topics/[slug]">) {
  const topic = find((await params).slug);
  if (!topic) return {};
  const [{ topics: c }, lang] = await Promise.all([getT(), getLang()]);
  const name = { topic: heading(topic, lang) };
  return { title: fmt(c.title, name), description: fmt(c.description, name), alternates: langAlternates(`/topics/${topic.slug}`, lang) };
}

export default async function TopicPage({ params }: PageProps<"/[lang]/topics/[slug]">) {
  const topic = find((await params).slug);
  if (!topic) notFound();
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const c = t.topics;
  const h2 = "text-[20px] font-semibold tracking-[-0.01em]";
  const link = "text-fg underline underline-offset-2";
  return (
    <Split
      side={
        <>
          <Link href="/topics" className="text-[13px] text-muted hover:text-fg">
            {c.indexTitle}
          </Link>
          <h1 className="page-title mt-3">{fmt(c.h1, { topic: heading(topic, lang) })}</h1>
          <Suspense fallback={null}>
            <Summary topic={topic} />
          </Suspense>
        </>
      }
    >
      <Suspense fallback={<p className="min-h-[60vh] text-muted">{t.common.loading}</p>}>
        <Servers topic={topic} />
      </Suspense>
      <div className="mt-16 grid gap-10 text-[15px] leading-7 text-muted sm:grid-cols-2">
        <section className="space-y-3">
          <h2 className={`${h2} text-fg`}>{c.howTitle}</h2>
          <p>{c.how}</p>
          <Link href="/docs#popularity" className={link}>
            {c.howLink}
          </Link>
        </section>
        <section className="space-y-3">
          <h2 className={`${h2} text-fg`}>{c.beforeTitle}</h2>
          <p>{c.before}</p>
          <Link href="/check" className={link}>
            {c.beforeLink}
          </Link>
        </section>
      </div>
      <section className="mt-16">
        <h2 className={h2}>{c.more}</h2>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-muted">
          {TOPICS.filter((x) => x !== topic).map((x) => (
            <li key={x.slug}>
              <Link href={`/topics/${x.slug}`} className="inline-block py-1 hover:text-fg">
                {topicLabel(x, lang)}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Split>
  );
}

async function Summary({ topic }: { topic: Topic }) {
  await connection(); // DB rows hold Date objects: render at request time
  const [{ total, official, high }, { topics: c }, lang] = await Promise.all([topicServers(topic.slug), getT(), getLang()]);
  return (
    <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted">
      {[fmt(c.listed, { n: num(total, lang), topic: topicLabel(topic, lang) }), official ? fmt(c.official, { n: official }) : c.noOfficial, high ? fmt(c.high, { n: high }) : ""].join(" ")}
    </p>
  );
}

async function Servers({ topic }: { topic: Topic }) {
  await connection(); // DB rows hold Date objects: render at request time
  const [{ rows: raw }, t, lang, bot] = await Promise.all([topicServers(topic.slug), getT(), getLang(), isBot()]);
  const rows = await inLang(raw, lang, !bot);
  const c = t.topics;
  const q = topic.slug.replaceAll("-", " ");
  return (
    <>
      <ol className="divide-y divide-line [&>li:first-child]:pt-0">
        {rows.map((s) => {
          const remote = s.kinds.includes("remote");
          const local = s.kinds.some((k) => k !== "remote");
          return (
            <li key={s.name} className="relative flex gap-4 py-5">
              <ServerIcon icon={s.icon} name={s.name} title={s.title} size={42} />
              <div className="min-w-0 flex-1">
                <h2 className="text-[17px] font-semibold leading-snug tracking-[-0.015em]">
                  <Link href={itemPath(s.name, "mcp")} className="after:absolute after:inset-0 hover:underline">
                    {s.title}
                  </Link>
                </h2>
                <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
                  <span className="truncate">{s.ownerName}</span>
                  {s.featured && (
                    <span title={t.card.officialTip} className="flex items-center gap-0.5 font-medium text-fg">
                      <Icon name="verified" size={14} />
                      {t.card.official}
                    </span>
                  )}
                </p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{s.description}</p>
                <ul className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
                  <li>
                    <SignalBadge count={s.signalCount} level={s.signalLevel} kinds={s.kinds} codeRead={s.codeRead} />
                  </li>
                  {(remote || local) && <li>{remote && local ? c.both : remote ? c.remote : c.local}</li>}
                  {s.auth === "key" && <li>{c.key}</li>}
                  {s.stars != null && (
                    <li className="inline-flex items-center gap-0.5">
                      <Icon name="star" size={13} />
                      {fmt(t.card.starsShort, { n: compact(s.stars, lang) })}
                    </li>
                  )}
                  {!!s.weeklyDownloads && (
                    <li className="inline-flex items-center gap-0.5" title={fmt(t.card.downloadsTitle, { n: num(s.weeklyDownloads, lang) })}>
                      <Icon name="download" size={13} />
                      {fmt(t.card.downloadsShort, { n: compact(s.weeklyDownloads, lang) })}
                    </li>
                  )}
                </ul>
              </div>
              <div className="relative z-10 shrink-0 self-start">
                <BundleButton small item={{ name: s.name, title: s.title, type: s.type, level: s.signalLevel }} />
              </div>
            </li>
          );
        })}
      </ol>
      <Link href={`/?q=${encodeURIComponent(q)}&type=mcp`} className="mt-4 inline-block text-[15px] underline underline-offset-2">
        {fmt(c.all, { q })}
      </Link>
    </>
  );
}
