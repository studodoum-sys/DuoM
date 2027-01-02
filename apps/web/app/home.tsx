import Link from "@/app/lang-link";
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { CopyButton } from "@/app/code";
import { SEV } from "@/app/advisory-links";
import { GitHubMark } from "@/app/github-mark";
import { HomeDemo, InView, Kinds, RiskField } from "@/app/home-demo";
import { SponsorBand } from "@/app/sponsor-band";
import { Icon } from "@/app/material-icon";
import { ServerIcon } from "@/app/server-card";
import { byline } from "@/lib/byline";
import { countServers, homePicks, listServers, topSkills } from "@/lib/catalog";
import { itemHref, parseParams, TYPES } from "@/lib/catalog-params";
import { fmt, localePath } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { compact, num } from "@/lib/format";
import { HOME } from "@/lib/home-text";
import { CLIENTS } from "@/lib/install-config";
import { spreadOwners } from "@/lib/spread-owners";
import { lookUpRepo } from "@/lib/submit";
import { topicLabel, TOPICS } from "@/lib/topics";

// No version here: npx keeps running a saved copy that fits "@1.4", but asks npm for the newest when none is named.
const AUDIT = "npx @duom/cli audit";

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
  const kind = (id: Kind, scene: React.ReactNode) => ({
    href: `/?type=${id}`,
    ...t.catalog.kinds[id],
    count: <Suspense fallback={t.catalog.kinds[id].name}><Count id={id} /></Suspense>,
    scene: <Suspense fallback={null}>{scene}</Suspense>,
  });
  return (
    <div className="moves space-y-20 pb-16 sm:space-y-28 sm:pb-24">
      {/* The words and the light under them are the first screen; scrolling fades them out and brings in the demo. */}
      <div className="on-dark full-bleed relative -mt-10 bg-bg text-fg">
        <section className="hero-words mx-auto flex max-w-page flex-col items-center justify-center px-6 pb-[14svh] pt-8 text-center">
          <h1 className="text-balance text-[clamp(36px,5vw,64px)] font-semibold leading-[1.12] tracking-[-0.045em]">{h.title}</h1>
          <p className="mt-4 max-w-xl text-balance text-[15px] leading-relaxed text-muted sm:mt-5 sm:text-[18px]">{h.sub}</p>
          <form action={localePath("/", lang)} role="search" className="mt-8 flex h-14 w-full max-w-[680px] items-center gap-2 rounded-card border border-fg/30 bg-bg pl-4 pr-1.5 transition-colors focus-within:border-fg/60 sm:mt-10 sm:h-16 sm:gap-3 sm:pl-5 sm:pr-2.5">
            <Icon name="search" size={20} className="shrink-0 text-muted" />
            <input type="search" name="q" required placeholder={h.placeholder} aria-label={t.catalog.searchAria} className="w-full min-w-0 text-ellipsis bg-transparent text-[16px] outline-none placeholder:text-[15px] placeholder:text-muted sm:placeholder:text-[16px]" />
            <button className="press btn btn-lg btn-main">{h.search}</button>
          </form>
          <p className="mt-3 flex flex-wrap justify-center gap-x-4 text-[14px] text-muted sm:mt-4 sm:gap-x-6 sm:text-[15px]">
            <span className="sr-only">{h.often}</span>
            {OFTEN.map((x) => <Link key={x.slug} href={`/topics/${x.slug}`} className="py-1.5 hover:text-fg hover:underline">{topicLabel(x, lang)}</Link>)}
          </p>
          <p className="mt-7 flex flex-wrap justify-center gap-2 sm:mt-9">
            <Link href="/check" className="press btn btn-lg btn-soft">{h.checkMine}</Link>
            <Link href="/docs#risk" className="press btn btn-lg btn-quiet">{h.how}</Link>
          </p>
        </section>
        <section className="demo-stage pointer-events-none relative mx-auto max-w-page">
          <Suspense fallback={null}>
            <Demo />
          </Suspense>
        </section>
      </div>

      <section className="space-y-8 sm:space-y-12">
        <InView><h2 className={h2}>{h.popular}</h2></InView>
        <Suspense fallback={<div className="h-[272px]" />}>
          <Popular />
        </Suspense>
      </section>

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
        <InView><h2 className={`${h2} max-w-4xl`}>{h.kindsTitle}</h2></InView>
        <Kinds items={[kind("mcp", <Chat />), kind("skill", <Skills />), kind("rule", <RuleFile />), kind("stack", <Layers />)]} />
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
        <div className="space-y-3 text-[15px] font-medium">
          <p className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link href="/check" className="hover:underline">{h.checkMine}</Link>
            <Link href="/docs#agents" className="hover:underline">{h.inAgent}</Link>
          </p>
          <p>
            <a href="https://github.com/studodoum-sys/DuoM" target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1.5">
              <GitHubMark /> <span className="group-hover:underline">{h.onGitHub}</span>
              <Suspense fallback={null}><Stars /></Suspense>
            </a>
          </p>
        </div>
        <p className="text-[14px] leading-relaxed text-muted">{fmt(h.worksWith, { tools: CLIENTS.map((c) => c.label).join(", ") })}</p>
        </InView>
      </section>
    </div>
  );
}

async function repoStars() {
  "use cache";
  const repo = await lookUpRepo("studodoum-sys", "DuoM");
  cacheLife({ stale: 30, revalidate: 30, expire: 60 }); // who gives a star sees it here within a minute
  return repo?.stargazers_count ?? null;
}

async function Stars() {
  await connection(); // not while building: a number from then would stay on the page
  const [n, { t, lang }] = await Promise.all([repoStars(), words()]);
  return n === null ? null : (
    <span title={fmt(t.card.starsTip, { n: num(n, lang) })} className="ml-1 inline-flex items-center gap-0.5 text-muted"><Icon name="star" size={16} /> {compact(n, lang)}</span>
  );
}

// MCP: one request, and the servers that each do a part of it.
async function Chat() {
  await connection();
  const { h } = await words();
  const { tools } = await homePicks();
  return (
    <div className="flex h-full flex-col justify-center gap-6 sm:gap-8">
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
  const top = await topSkills();
  // Two columns that pass each other; phones show the first.
  return (
    <div className="climb-view grid h-full gap-8 sm:grid-cols-2">
      {[top.slice(0, 10), top.slice(10)].map((col, c) => (
        <ul key={c} className={`climb ${c ? "climb-down hidden sm:block" : ""}`}>
          {[...col, ...col].map((r, n) => (
            <li key={n} className="flex items-center gap-4 pb-6">
              <ServerIcon icon={r.icon} name={r.name} title={r.title} size={56} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[17px] font-semibold">{r.title}</span>
                <span className="block truncate text-[14px] text-muted">{byline(t, r)}{r.installs ? `, ${fmt(h.installs, { n: compact(r.installs, lang) })}` : ""}</span>
              </span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

// Rules: a real file from the catalog, read line by line.
async function RuleFile() {
  await connection();
  const lines = (await homePicks()).rule.split("\n").filter((l) => l.startsWith("- ")).slice(0, 7);
  return (
    <div className="fade-down h-full pt-2">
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
    <div className="grid h-full items-center sm:grid-cols-[1fr_minmax(0,260px)] sm:gap-6">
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
