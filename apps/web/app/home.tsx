import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AUDIT } from "@/app/audit-command";
import { CopyButton } from "@/app/code";
import { SEV } from "@/app/advisory-links";
import { HomeDemo, InView, RiskField } from "@/app/home-demo";
import { SponsorBand } from "@/app/sponsor-band";
import { Icon } from "@/app/material-icon";
import { ServerIcon } from "@/app/server-card";
import { byline } from "@/lib/byline";
import { countServers, homePicks, listServers, skillRows } from "@/lib/catalog";
import { itemHref, parseParams, TYPES } from "@/lib/catalog-params";
import { fmt, localePath } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { compact, num } from "@/lib/format";
import { HOME } from "@/lib/home-text";
import { CLIENTS } from "@/lib/install-config";
import { spreadOwners } from "@/lib/spread-owners";
import { topicLabel, TOPICS } from "@/lib/topics";

type Kind = (typeof TYPES)[number]["id"];
const h2 = "font-display text-balance text-[34px] font-semibold leading-[1.12] tracking-[-0.04em] sm:text-[56px]";

// One real line for each promise in h.care.
const CARE = [
  <><span className="text-sev-high">⬣</span> mcp-remote@0.1.15 <span className="text-muted">CVE-2025-6514</span></>,
  "npx -y @playwright/mcp@0.0.86",
  "npx @duom/cli undo",
  <>GITHUB_TOKEN=<span className="text-muted">••••••••</span></>,
].map((x, i) => <span key={i}>{x}</span>);

const OFTEN = TOPICS.filter((x) => ["github", "notion", "slack", "figma", "postgresql"].includes(x.slug));

async function words() {
  const [lang, t] = await Promise.all([getLang(), getT()]);
  return { lang, t, h: HOME[lang] };
}

// First what DuoM is and a search, then what people use most, then the rest: the order a first-time visitor needs.
export async function Landing() {
  const { h, t, lang } = await words();
  return (
    <div className="home-motion space-y-20 pb-16 sm:space-y-28 sm:pb-24">
      {/* The words are the first screen; scrolling fades them out and brings in the demo. */}
      <div className="on-dark full-bleed relative -mt-10 bg-bg text-fg">
        <section className="hero-words mx-auto flex max-w-page flex-col justify-center gap-7 px-6 py-8 sm:gap-10">
          <h1 className="text-balance text-[clamp(38px,6.6vw,84px)] font-semibold leading-[1.1] tracking-[-0.045em]">{h.title}</h1>
          <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
            <div className="space-y-4">
              <p className="max-w-lg text-pretty text-[15px] leading-relaxed text-muted sm:text-[17px]">{h.sub}</p>
              <p className="flex flex-wrap gap-2 pt-1">
                <Link href="/check" className="press btn btn-lg btn-main">{h.checkMine}</Link>
                <Link href="/docs#risk" className="press btn btn-lg btn-soft">{h.how}</Link>
              </p>
            </div>
            <div className="space-y-3">
            <form action={localePath("/", lang)} role="search" className="flex h-14 items-center gap-3 rounded-card border border-line bg-bg pl-5 pr-1.5 transition-colors focus-within:border-fg/50">
              <Icon name="search" size={20} className="shrink-0 text-muted" />
              <input type="search" name="q" required placeholder={h.placeholder} aria-label={t.catalog.searchAria} className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-muted" />
              <button className="press btn btn-lg btn-soft">{h.search}</button>
            </form>
            <p className="hidden flex-wrap gap-x-4 gap-y-1.5 text-[14px] sm:flex">
              <span className="text-muted">{h.often}</span>
              {OFTEN.map((x) => <Link key={x.slug} href={`/topics/${x.slug}`} className="hover:underline">{topicLabel(x, lang)}</Link>)}
            </p>
            </div>
          </div>
        </section>
        <section className="demo-stage pointer-events-none relative mx-auto max-w-page">
          <Suspense fallback={null}>
            <Demo />
          </Suspense>
        </section>
      </div>

      <section className="grid gap-y-8 lg:grid-cols-12 lg:gap-x-16">
        <InView className="self-start lg:sticky lg:top-28 lg:col-span-5"><h2 className={h2}>{h.careTitle}</h2></InView>
        <ul className="divide-y divide-line lg:col-span-7">
          {h.care.map((x, i) => (
            <li key={x.name} className="space-y-2 py-7 first:pt-0 last:pb-0 lg:first:pt-3">
              <h3 className="text-[20px] font-semibold tracking-[-0.02em] sm:text-[24px]">{x.name}</h3>
              <p className="max-w-xl text-pretty text-[15px] leading-relaxed text-muted sm:text-[16px]">{x.text}</p>
              <p className="break-words pt-1 font-mono text-[13px] sm:text-[14px]">{CARE[i]}</p>
            </li>
          ))}
        </ul>
      </section>

      <Suspense fallback={<div className="h-[800px]" />}>
        <Risk />
      </Suspense>

      <section className="space-y-8 sm:space-y-12">
        <InView><h2 className={h2}>{h.popular}</h2></InView>
        <Suspense fallback={<div className="h-[272px]" />}>
          <Popular />
        </Suspense>
      </section>

      <section className="space-y-8 sm:space-y-12">
        <InView><h2 className={`${h2} max-w-4xl`}>{h.kindsTitle}</h2></InView>
        <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
          <Panel id="mcp" wide><Suspense fallback={null}><Chat /></Suspense></Panel>
          <Panel id="skill"><Suspense fallback={null}><Skills /></Suspense></Panel>
          <Panel id="rule"><Suspense fallback={null}><RuleFile /></Suspense></Panel>
          <Panel id="stack" wide><Suspense fallback={null}><Layers /></Suspense></Panel>
        </div>
      </section>

      <SponsorBand />

      <section>
        <InView className="mx-auto max-w-3xl space-y-7 text-center">
        <h2 className={h2}>{h.endTitle}</h2>
        <p className="mx-auto max-w-xl text-pretty text-[16px] leading-relaxed text-muted sm:text-[19px]">{h.endText}</p>
        <div className="mx-auto flex max-w-md items-center justify-between gap-3 rounded-card bg-surface py-3 pl-6 pr-4">
          <code className="min-w-0 font-mono text-[14px] sm:text-[17px]">{AUDIT}</code>
          <CopyButton text={AUDIT} className="hover:bg-line" />
        </div>
        <p className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px] font-medium">
          <Link href="/check" className="hover:underline">{h.checkMine}</Link>
          <Link href="/docs#agents" className="hover:underline">{h.inAgent}</Link>
        </p>
        <p className="text-[14px] leading-relaxed text-muted">{fmt(h.worksWith, { tools: CLIENTS.map((c) => c.label).join(", ") })}</p>
        </InView>
      </section>
    </div>
  );
}

// One of the four kinds: a working picture of it on top, what it is underneath.
async function Panel({ id, wide = false, children }: { id: Kind; wide?: boolean; children: React.ReactNode }) {
  const { t } = await words();
  return (
    <InView className={wide ? "lg:col-span-7" : "lg:col-span-5"}>
      <Link href={`/?type=${id}`} className="rise group flex h-full flex-col overflow-hidden rounded-[28px] bg-surface">
        <div aria-hidden className="relative h-[360px] overflow-hidden sm:h-[430px]">{children}</div>
        <div className="flex flex-1 flex-col gap-2 p-6 sm:p-8">
          <h3 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.03em] sm:text-[32px]">{t.catalog.kinds[id].name}</h3>
          <p className="max-w-lg flex-1 text-pretty text-[16px] leading-relaxed text-muted sm:text-[17px]">{t.catalog.kinds[id].text}</p>
          <p className="flex items-center gap-1 pt-2 text-[15px] font-semibold group-hover:underline">
            <Suspense fallback={t.catalog.kinds[id].name}><Count id={id} /></Suspense>
            <Icon name="chevronRight" size={18} />
          </p>
        </div>
      </Link>
    </InView>
  );
}

// MCP: one request, and the servers that each do a part of it.
async function Chat() {
  await connection();
  const { h } = await words();
  const { tools } = await homePicks();
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-6 sm:gap-8 sm:px-12">
      <p className="flex gap-3 text-[19px] font-medium leading-snug tracking-[-0.02em] sm:gap-4 sm:text-[27px]">
        <span className="text-muted">&gt;</span>
        <span className="max-w-[20em] text-pretty">{h.chat.ask}<span className="demo-caret blink" /></span>
      </p>
      <ul className="space-y-3 sm:space-y-4">
        {tools.map((r, i) => (
          <li key={r.name} style={{ "--i": i } as React.CSSProperties} className="beat flex items-center gap-4 sm:gap-5">
            <ServerIcon icon={r.icon} name={r.name} title={r.title} size={46} />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-muted sm:text-[14px]">{r.title}</span>
              <span className="block truncate text-[16px] font-medium sm:text-[20px]">{h.chat.did[i]}</span>
            </span>
            <Icon name="check" size={22} />
          </li>
        ))}
      </ul>
    </div>
  );
}

// Skills: the most popular one of each maker, passing by.
async function Skills() {
  await connection();
  const { h, t, lang } = await words();
  const top = spreadOwners(await skillRows()).slice(0, 14);
  return (
    <div className="climb-view h-full px-6 sm:px-8">
      <ul className="climb">
        {[...top, ...top].map((r, n) => (
          <li key={n} className="flex items-center gap-4 pb-6">
            <ServerIcon icon={r.icon} name={r.name} title={r.title} size={56} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[17px] font-semibold sm:text-[19px]">{r.title}</span>
              <span className="block truncate text-[14px] text-muted">{byline(t, r)}{r.installs ? `, ${fmt(h.installs, { n: compact(r.installs, lang) })}` : ""}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Rules: a real file from the catalog, read line by line.
async function RuleFile() {
  await connection();
  const lines = (await homePicks()).rule.split("\n").filter((l) => l.startsWith("- ")).slice(0, 7);
  return (
    <div className="fade-down h-full px-6 pt-8 sm:px-8 sm:pt-10">
      <p className="pb-5 font-mono text-[14px] text-muted">AGENTS.md</p>
      <ul className="space-y-3.5 text-[15px] leading-relaxed sm:text-[17px]">
        {lines.map((l, i) => <li key={l} style={{ "--i": i } as React.CSSProperties} className="beat">{l}</li>)}
      </ul>
    </div>
  );
}

// Stacks: the parts of a real one, as layers that come apart and close again.
async function Layers() {
  await connection();
  const { h, t } = await words();
  const { stack } = await homePicks();
  const parts = stack.members.filter((m, i, all) => m.icon && all.findIndex((x) => x.icon === m.icon) === i).slice(0, 5);
  return (
    <div className="grid h-full items-center sm:grid-cols-[1fr_minmax(0,300px)] sm:gap-6 sm:pr-10">
      <div className="grid h-full place-items-center">
        <ul className="layers">
          {parts.map((m, i) => (
            <li key={m.name} style={{ "--n": parts.length - 1 - i } as React.CSSProperties}>
              <ServerIcon icon={m.icon} name={m.name} title={m.title} size={128} />
            </li>
          ))}
        </ul>
      </div>
      <div className="hidden space-y-5 sm:block">
        <p>
          <span className="block text-[21px] font-semibold tracking-[-0.02em]">{stack.title}</span>
          <span className="block text-[14px] text-muted">{fmt(h.parts, { n: stack.members.length })}</span>
        </p>
        <ul className="space-y-3">
          {parts.map((m) => (
            <li key={m.name}>
              <span className="block truncate text-[16px] font-medium">{m.title}</span>
              <span className="block text-[13px] text-muted">{t.card.types[m.type]}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// The whole catalog at once. Dark in both themes, like the first screen.
async function Risk() {
  await connection();
  const { h, t, lang } = await words();
  const { risk } = await homePicks();
  const levels = [["high", "⬣"], ["medium", "▲"], ["low", "●"]] as const;
  return (
    <section className="on-dark full-bleed bg-bg py-10 text-fg sm:py-14">
      <div className="mx-auto grid max-w-page gap-6 px-6 pb-10 sm:pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-end lg:gap-16">
        <InView><h2 className={h2}>{h.risk.title}</h2></InView>
        <InView className="space-y-5">
          <p className="text-pretty text-[16px] leading-relaxed text-muted sm:text-[18px]">{fmt(h.risk.text, { total: num(risk.total, lang) })}</p>
          <ul className="flex flex-wrap gap-x-7 gap-y-2 text-[15px]">
            {levels.map(([l, shape]) => (
              <li key={l} className="flex items-center gap-2"><span aria-hidden className={SEV[l]}>{shape}</span>{t.signals.severity[l]}<span className="font-semibold tabular-nums">{num(risk[l], lang)}</span></li>
            ))}
            <li><Link href="/docs#risk" className="font-semibold hover:underline">{h.how}</Link></li>
          </ul>
        </InView>
      </div>
      <RiskField {...risk} />
    </section>
  );
}

const MCP = parseParams({ type: "mcp" });
const PICK = { name: "io.github.microsoft/playwright-mcp", title: "Playwright MCP", icon: null, by: "microsoft", downloads: "" };

async function Demo() {
  await connection();
  const { h, t, lang } = await words();
  const all = spreadOwners((await listServers(MCP, 0)).rows).slice(0, 16).map((r) => ({
    name: r.name, title: r.title, icon: r.icon, by: byline(t, r),
    downloads: r.weeklyDownloads ? fmt(h.weekly, { n: compact(r.weeklyDownloads, lang) }) : "",
  }));
  const others = all.filter((r) => r.name !== PICK.name);
  const rows = [...others.slice(0, 4), all.find((r) => r.name === PICK.name) ?? PICK, ...others.slice(4, 6)];
  return <HomeDemo text={h.demo} findings={h.findings} rows={rows} pick={rows.findIndex((r) => r.name === PICK.name)} />;
}

// Two rows that keep sliding past each other.
async function Popular() {
  await connection(); // DB rows build Date objects: render at request time
  const { h, t, lang } = await words();
  const { rows } = await listServers(MCP, 0);
  const top = spreadOwners(rows).slice(0, 16);
  return (
    <div className="full-bleed space-y-4">
      {[top.slice(0, 8), top.slice(8)].map((row, i) => (
        <div key={i} className="slide-view">
          <ul className={`slide-row flex w-max ${i ? "" : "slide-right"}`}>
            {[...row, ...row].map((r, n) => (
              <li key={n} className="pr-4" aria-hidden={n >= row.length || undefined}>
                <Link href={itemHref(r.name, r.type)} tabIndex={n < row.length ? undefined : -1} className="press flex w-[290px] items-center gap-4 rounded-[20px] bg-surface p-5 hover:bg-line sm:w-[340px]">
                  <ServerIcon icon={r.icon} name={r.name} title={r.title} size={60} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-semibold">{r.title}</span>
                    <span className="block truncate text-[13px] leading-6 text-muted">{r.weeklyDownloads ? fmt(h.weekly, { n: compact(r.weeklyDownloads, lang) }) : byline(t, r)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

async function Count({ id }: { id: Kind }) {
  await connection();
  const { h, lang } = await words();
  return fmt(h.seeAll, { n: num(await countServers(parseParams({ type: id })), lang) });
}
