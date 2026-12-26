import { Suspense } from "react";
import { Reviews } from "@/app/reviews";
import Link from "@/app/lang-link";
import { isBot } from "@/lib/bot";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getItem, getItems, httpsOnly, makerSkills, skillNeeds } from "@/lib/catalog";
import { makerName } from "@/lib/skill-shelves";
import { Crumbs } from "./crumbs";
import { itemHref } from "@/lib/catalog-params";
import { ago, num } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { docInLang, inLang } from "@/lib/translate-page";
import { TranslatedDoc } from "./translated-doc";
import { Description } from "@/app/description";
import { ItemInstall } from "./item-install";
import { Official } from "./official";
import { RiskLine } from "./risk-line";
import { ServerIcon, SignalBadge } from "./server-card";
import { STARTER_SERVICES } from "@/lib/content/stacks";
import { byline } from "@/lib/byline";
import { CachedReadme as Readme } from "@/app/[lang]/servers/[...name]/readme";
import { SignalsPanel } from "./signals-panel";
import { BundleButton } from "./bundle-button";
import { Icon } from "@/app/material-icon";
import { plainSummary } from "@/lib/skill-text";

// First sentence of a description, for the skill page's lead; short descriptions come back whole.
export function firstSentence(d: string) {
  if (d.length <= 160) return d;
  const m = d.match(/^[\s\S]{20,220}?[.!?。！？](?=\s|$)/);
  return m ? m[0] : `${d.slice(0, 200).replace(/\s+\S*$/, "")}…`; // cut at a word boundary
}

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
  const needs = c?.kind === "skill" ? await skillNeeds(s) : [];
  const more = c?.kind === "skill" ? await inLang(await makerSkills(s.ownerName, s.name), lang, !bot) : [];
  const maker = c?.kind === "skill" ? makerName(s.ownerName) : s.ownerName;
  const lead = firstSentence(plainSummary(s.description));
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
      <Crumbs type={s.type} title={s.title} t={t} />
      {c?.kind === "skill" ? (
        <header className="space-y-5 pb-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
            <ServerIcon icon={s.icon} name={s.name} title={s.title} size={72} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <h1 className="page-title">{s.title}</h1>
              <p className="flex flex-wrap items-center gap-x-3 text-muted">
                {byline(t, s)}
                {s.featured && <Official t={t} className="text-fg" />}
              </p>
            </div>
          </div>
          {lead === s.description ? (
            <Description s={s} t={t} />
          ) : (
            <div className="max-w-3xl space-y-2">
              <p className="text-pretty text-[17px] leading-relaxed">{lead}</p>
              {/* SKILL.md descriptions are written for the agent ("Use when ..."): the full text stays one click away. */}
              <details className="text-[13px] text-muted">
                <summary className="cursor-pointer select-none hover:text-fg">{t.item.agentDesc}</summary>
                <div className="mt-2 text-fg">
                  <Description s={s} t={t} />
                </div>
              </details>
            </div>
          )}
        </header>
      ) : (
      <header className="space-y-5 pb-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
          <ServerIcon icon={s.icon} name={s.name} title={s.title} size={72} />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-baseline justify-between gap-4">
              <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 page-title">
                {s.title}
                <span className="font-sans text-[14px] font-normal tracking-normal text-muted">{t.card.types[s.type]}</span>
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 text-muted">
              <span>{byline(t, s)}</span>
              {s.duomInstalls > 0 && <span>{fmt(t.item.installsValue, { n: num(s.duomInstalls, lang) })}</span>}
              {repo && (
                <a href={repo} {...ext} className="hover:text-fg">
                  {t.item.repository}
                </a>
              )}
            </div>
          </div>
        </div>
        <Description s={s} t={t} />
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span>{t.categories[s.category]}</span>
          {s.license && <span>{fmt(t.item.license, { license: s.license })}</span>}
          {s.installs != null && <span title={t.card.installsTip}>{fmt(t.card.installsShort, { n: num(s.installs, lang) })}</span>}
          {s.stars != null && <span>★ GitHub {num(s.stars, lang)}</span>}
          {c?.kind === "stack" && <span>{fmt(t.item.items, { n: c.members.length })}</span>}
          <span>{fmt(t.item.updated, { ago: ago(s.registryUpdatedAt, lang) })}</span>
          <span className="font-mono">{s.name}</span>
          <a href={`/report?item=${encodeURIComponent(s.name)}`} rel="nofollow" className="hover:text-fg">
            {t.item.report}
          </a>
        </div>
      </header>
      )}

      <div className="grid gap-x-14 gap-y-10 md:grid-cols-[minmax(0,1fr)_280px] md:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_344px]">
        <section className="min-w-0 space-y-3">
          {/* Phones: one line of risk before install, the details right after it, as on server pages. */}
          <RiskLine count={s.signalCount} level={s.signalLevel} type={type} label={t.signals.title} />
          <h2 className="text-[20px] font-semibold">{t.item.install}</h2>
          <ItemInstall name={s.name} type={type} highSignals={highSignals} ruleBody={c?.kind === "rule" ? c.body : undefined} sourceUrl={source} needs={needs} />
          <BundleButton item={{ name: s.name, title: s.title, type: s.type, level: s.signalLevel }} />
          <div id="risk" className="scroll-mt-32 pt-10 md:hidden [&>div:first-child]:border-t-0 [&>div:first-child]:pt-0">{s.signals.length ? <SignalsPanel signals={s.signals} count={s.signalCount} level={s.signalLevel} type={type} note={NOTE[type]} /> : <p className="text-[13px] text-muted">{NOTE[type]}</p>}</div>

          {c?.kind === "stack" && (
            <>
              {[
                { heading: t.item.whatsIn, list: c.members },
                { heading: t.starter.services, list: services },
              ].map(({ heading, list }) =>
                list.length ? (
                  <div key={heading} className="space-y-3">
                    <h2 className="pt-10 text-[20px] font-semibold">{heading}</h2>
                    <ul className="divide-y divide-line">
                      {list.map((m) => {
                        const r = members.get(m);
                        return (
                          <li key={m} className="flex items-center gap-3 py-3">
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
                                <span className="shrink-0 text-[12px] text-muted">{t.card.types[r.type]}</span>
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

          {c?.kind === "skill" && (
            <details className="pt-4 text-[13px] text-muted">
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
          {s.readmeMd && (
            <>
              <h2 className="pt-10 text-[20px] font-semibold">{c?.kind === "skill" ? "SKILL.md" : t.item.theRule}</h2>
              <TranslatedDoc
                original={<Readme md={s.readmeMd} base={base} />}
                translated={doc?.translated ? <Readme md={doc.md} base={base} /> : undefined}
                pending={!!doc?.pending}
              />
            </>
          )}
        </section>

        <aside className="min-w-0 space-y-7 md:row-span-2 [&>div:first-child]:border-t-0 [&>div:first-child]:pt-0 [&>div:first-child>div]:border-t-0 [&>div:first-child>div]:pt-0">
          {c?.kind === "skill" && (
            <div className="space-y-3 border-t border-line pt-4">
              <a
                href={`/api/download/${s.name.split("/").map(encodeURIComponent).join("/")}`}
                download
                className="press btn btn-soft w-full"
              >
                <Icon name="download" size={18} />
                {t.item.downloadZip}
              </a>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
                <dt className="text-muted">{t.item.metaLicense}</dt>
                <dd>{s.license ?? t.item.licenseInRepo}</dd>
                <dt className="text-muted">{t.item.metaFiles}</dt>
                <dd>{c.files.length}</dd>
                <dt className="text-muted">{t.item.metaUpdated}</dt>
                <dd>{ago(s.registryUpdatedAt, lang)}</dd>
                <dt className="text-muted">GitHub</dt>
                <dd className="min-w-0">
                  <a href={`https://github.com/${c.repo}`} {...ext} className="block truncate hover:underline">
                    {c.repo}
                  </a>
                  {s.stars != null && (
                    <span className="text-muted" title={fmt(t.item.repoStarsTip, { repo: c.repo })}>
                      {fmt(t.item.repoStars, { n: num(s.stars, lang) })}
                    </span>
                  )}
                </dd>
              </dl>
              <p className="text-[12px] leading-relaxed text-muted">{fmt(t.item.licenseNote, { license: s.license ?? t.item.licenseInRepo })}</p>
              <p className="flex gap-3 text-[12px] text-muted">
                {source && (
                  <a href={source} {...ext} className="hover:text-fg">
                    {t.item.skillFolder}
                  </a>
                )}
                <a href={`/report?item=${encodeURIComponent(s.name)}`} rel="nofollow" className="hover:text-fg">
                  {t.item.report}
                </a>
              </p>
            </div>
          )}
          <div className="hidden md:block">
            <SignalsPanel signals={s.signals} count={s.signalCount} level={s.signalLevel} type={type} note={NOTE[type]} />
          </div>
          {more.length > 0 && (
            <section className="space-y-2 border-t border-line pt-4">
              <h2 className="text-[15px] font-semibold">
                <Link href={`/?type=skill&by=${encodeURIComponent(s.ownerName)}`} className="hover:underline">
                  {fmt(t.item.moreFrom, { maker })}
                </Link>
              </h2>
              <ul className="space-y-2">
                {more.map((m) => (
                  <li key={m.name}>
                    <Link href={itemHref(m.name, m.type)} className="flex gap-3 rounded-card bg-surface p-3 hover:bg-line">
                      <ServerIcon icon={m.icon} name={m.name} title={m.title} size={32} />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium">{m.title}</span>
                        <span className="line-clamp-2 text-[12px] leading-[1.45] text-muted">{m.description}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
        <div className="min-w-0 md:col-start-1">
          <Suspense fallback={null}>
            <Reviews item={s.name} />
          </Suspense>
        </div>
      </div>
    </article>
  );
}
