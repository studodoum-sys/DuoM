import { Suspense } from "react";
import { Reviews } from "@/app/reviews";
import Link from "next/link";
import { isBot } from "@/lib/bot";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getItem, getItems, httpsOnly } from "@/lib/catalog";
import { itemHref } from "@/lib/catalog-params";
import { ago, num } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { docInLang, inLang } from "@/lib/translate-page";
import { TranslatedDoc } from "./translated-doc";
import { Description } from "@/app/description";
import { ItemInstall } from "./item-install";
import { ServerIcon, SignalBadge } from "./server-card";
import { STARTER_SERVICES } from "@/lib/content/stacks";
import { byline } from "@/lib/byline";
import { CachedReadme as Readme } from "@/app/[lang]/servers/[...name]/readme";
import { SignalsPanel } from "./signals-panel";
import { BundleButton } from "./bundle-button";

const ext = { target: "_blank", rel: "noopener noreferrer ugc nofollow" };

// Detail page for skills, stacks and rules. `name` is the full item name (skill/owner/repo/slug, stack/slug, rule/slug).
export async function ItemDetail({ name: pending }: { name: Promise<string> }) {
  await connection(); // DB rows build Date objects: render at request time
  const name = await pending;
  const [found, t, lang, bot] = await Promise.all([getItem(name), getT(), getLang(), isBot()]);
  const s = found && (await inLang([found], lang, !bot))[0];
  const NOTE: Record<string, string> = { skill: t.signals.noteSkill, stack: t.signals.noteStack, rule: t.signals.noteRule };
  if (!s || s.status !== "active" || s.type === "mcp") notFound();
  const c = s.content;
  const type = s.type as "skill" | "rule" | "stack";
  const services = s.name === "stack/starter" ? STARTER_SERVICES : []; // the starter's "connect a service you use" list
  const members = c?.kind === "stack" ? await getItems([...c.members, ...services]) : new Map();
  const doc = s.readmeMd ? await docInLang(s.name, s.readmeMd, lang, !bot) : null;
  const highSignals = s.signals.filter((x) => x.severity === "high").map((x) => x.message);
  const repo = httpsOnly(s.repoUrl);
  const source = httpsOnly(s.websiteUrl);
  // Skill files are shown and linked at the commit DUOM checked.
  const base =
    c?.kind === "skill"
      ? { raw: `https://raw.githubusercontent.com/${c.repo}/${c.commit}/${c.dir ? `${c.dir}/` : ""}`, blob: `https://github.com/${c.repo}/blob/${c.commit}/${c.dir ? `${c.dir}/` : ""}` }
      : { raw: "https://duom.invalid/", blob: "https://duom.invalid/" };

  return (
    <article className="fade-in space-y-6 pt-4">
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex items-start gap-4">
          <ServerIcon icon={s.icon} name={s.name} title={s.title} size={64} />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-baseline justify-between gap-4">
              <h1 className="flex items-center gap-2 text-2xl font-semibold">
                {s.title}
                <span className="rounded border border-line px-1.5 text-[12px] font-normal leading-5 text-muted">{t.card.types[s.type]}</span>
              </h1>
              {c?.kind === "skill" && <span className="font-mono text-muted">@{s.version}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 text-muted">
              <span>{byline(t, s)}</span>
              <span>{fmt(t.item.installsValue, { n: num(s.duomInstalls, lang) })}</span>
              {repo && (
                <a href={repo} {...ext} className="hover:text-fg">
                  {t.item.repository}
                </a>
              )}
              <a href={`/report?item=${encodeURIComponent(s.name)}`} className="hover:text-fg">
                {t.item.report}
              </a>
              {source && (
                <a href={source} {...ext} className="hover:text-fg">
                  {t.item.skillFolder}
                </a>
              )}
            </div>
          </div>
        </div>
        <Description s={s} t={t} />
        {c?.kind === "skill" && (
          <div className="flex max-w-3xl flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line px-4 py-3 text-[14px]">
            <span className="text-muted">{t.item.originalBy}</span>
            <a href={`https://github.com/${c.repo.split("/")[0]}`} {...ext} className="font-medium hover:underline">
              {c.repo.split("/")[0]}
            </a>
            <span className="text-muted">{t.item.in}</span>
            <a href={`https://github.com/${c.repo}`} {...ext} className="font-mono hover:underline">
              github.com/{c.repo} ↗
            </a>
            <span className="text-muted">
              · {fmt(t.item.licenseNote, { license: s.license ?? t.item.licenseInRepo })}
            </span>
          </div>
        )}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span>{t.categories[s.category]}</span>
          {s.license && <span>{fmt(t.item.license, { license: s.license })}</span>}
          {s.installs != null && <span title={t.card.installsTip}>{fmt(t.card.installsShort, { n: num(s.installs, lang) })}</span>}
          {s.stars != null && (
            <span title={c?.kind === "skill" ? fmt(t.card.repoStarsTip, { repo: c.repo }) : undefined}>
              {c?.kind === "skill" ? fmt(t.card.repoStarsShort, { n: num(s.stars, lang) }) : `★ GitHub ${num(s.stars, lang)}`}
            </span>
          )}
          {c?.kind === "skill" && <span>{fmt(t.item.files, { n: c.files.length })}</span>}
          {c?.kind === "stack" && <span>{fmt(t.item.items, { n: c.members.length })}</span>}
          <span>{fmt(t.item.updated, { ago: ago(s.registryUpdatedAt, lang) })}</span>
          <span className="font-mono">{s.name}</span>
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-[1fr_280px]">
        <section className="min-w-0 space-y-3">
          {/* Phones: signals before install, as on server pages. */}
          <div className="pb-5 md:hidden [&>div:first-child]:border-t-0 [&>div:first-child]:pt-0"><SignalsPanel signals={s.signals} count={s.signalCount} level={s.signalLevel} type={type} note={NOTE[type]} /></div>
          <h2 className="text-[15px] font-semibold">{t.item.install}</h2>
          <ItemInstall name={s.name} type={type} highSignals={highSignals} ruleBody={c?.kind === "rule" ? c.body : undefined} sourceUrl={source} />

          {c?.kind === "stack" && (
            <>
              {[
                { heading: t.item.whatsIn, list: c.members },
                { heading: t.starter.services, list: services },
              ].map(({ heading, list }) =>
                list.length ? (
                  <div key={heading} className="space-y-3">
                    <h2 className="pt-6 text-[15px] font-semibold">{heading}</h2>
                    <ul className="divide-y divide-line rounded-card border border-line">
                      {list.map((m) => {
                        const r = members.get(m);
                        return (
                          <li key={m} className="flex items-center gap-3 px-3 py-2.5">
                            {r ? (
                              <>
                                <ServerIcon icon={r.icon} name={r.name} title={r.title} size={32} />
                                <div className="min-w-0 flex-1">
                                  <Link href={itemHref(r.name, r.type)} className="font-medium hover:underline">
                                    {r.title}
                                  </Link>
                                  <p className="truncate text-[13px] text-muted">{c.notes?.[m]?.[lang === "ko" ? "ko" : "en"] ?? r.description}</p>
                                </div>
                                {c.notes && (
                                  <span className="hidden shrink-0 text-[12px] sm:inline">
                                    <SignalBadge count={r.signalCount} level={r.signalLevel} type={r.type} kinds={r.kinds} codeRead={r.codeRead} />
                                  </span>
                                )}
                                <span className="rounded border border-line px-1.5 text-[11px] leading-[18px] text-muted">{t.card.types[r.type]}</span>
                              </>
                            ) : (
                              <span className="text-muted">{fmt(t.item.notInCatalog, { name: m })}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null,
              )}
            </>
          )}

          {s.readmeMd && (
            <>
              <h2 className="pt-6 text-[15px] font-semibold">{c?.kind === "skill" ? "SKILL.md" : t.item.theRule}</h2>
              <TranslatedDoc
                original={<Readme md={s.readmeMd} base={base} />}
                translated={doc?.translated ? <Readme md={doc.md} base={base} /> : undefined}
                pending={!!doc?.pending}
              />
            </>
          )}
          {c?.kind === "skill" && (
            <details className="text-[13px] text-muted">
              <summary className="cursor-pointer">{fmt(t.item.filesCount, { n: c.files.length })}</summary>
              <ul className="mt-2 space-y-0.5 font-mono text-[12px]">
                {c.files.map((f) => (
                  <li key={f.path}>
                    <a href={`${base.blob}${f.path}`} {...ext} className="hover:text-fg">
                      {f.path}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>

        <aside className="min-w-0 space-y-4">
          <BundleButton item={{ name: s.name, title: s.title, type: s.type, level: s.signalLevel }} />
          <div className="hidden md:block">
            <SignalsPanel signals={s.signals} count={s.signalCount} level={s.signalLevel} type={type} note={NOTE[type]} />
          </div>
        </aside>
      </div>
      <Suspense fallback={null}>
        <Reviews item={s.name} />
      </Suspense>
    </article>
  );
}
