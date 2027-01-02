import { Reviews } from "@/app/reviews";
import Link from "@/app/lang-link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { getServer, httpsOnly, itemMeta, itemPath, relatedTo } from "@/lib/catalog";
import { Code } from "@/app/code";
import { BundleButton } from "@/app/bundle-button";
import { WatchToggle } from "@/app/watch-button";
import { watchEnabled, watchedServers } from "@/app/watch-actions";
import { openRemote } from "@/lib/tools";
import { installedPackage } from "@/lib/watch";
import { SITE } from "@/lib/site";
import { bundleFiles, installOptions } from "@/lib/install-config";
import { runLabel } from "@/lib/catalog-params";
import { decodeSegment } from "@/lib/segment";
import { ago, dateLong, num } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { docInLang, inLang } from "@/lib/translate-page";
import { CodePanel, CodeSummary } from "@/app/code-panel";
import { ToolList } from "@/app/tool-list";
import { verifiable, Verified } from "@/app/verified";
import { TranslatedDoc } from "@/app/translated-doc";
import { Description } from "@/app/description";
import { Official } from "@/app/official";
import { ServerIcon } from "@/app/server-card";
import { Crumbs } from "@/app/crumbs";
import { topicLabel, topicsOf } from "@/lib/topics";
import { SignalsPanel } from "@/app/signals-panel";
import { safetyAnswer } from "@/lib/safety-answer";
import { guideFor } from "../../guides/content";
import { officialFor } from "@/lib/known-servers";
import { koName } from "@/lib/ko-names";
import { vendorOf } from "@/lib/vendors";
import { getSession } from "@/lib/auth";
import { isBot } from "@/lib/bot";
import { canEditServer } from "@/lib/permissions";
import { makerLogin } from "@/lib/maker";
import { SignInLink } from "@/app/auth-buttons";
import { SignInBand } from "@/app/sign-in-band";
import { Taste } from "@/app/taste";
import { domainVerified, popularityParts } from "@/lib/popularity-score";
import { getReadme, readmeBase } from "@/lib/readme";
import { newerRelease, repoServerVersion } from "@/lib/latest";
import { compareHref } from "@/lib/versions";
import { PINNED } from "@/lib/code-scan";
import { IconEditor } from "./icon-editor";
import { NoteEditor } from "./note-editor";
import { claudeApp } from "@/lib/claude-app";
import { FilePanel, InstallPanel } from "./install-tabs";
import { CachedReadme as Readme } from "./readme";
import { Icon } from "@/app/material-icon";

export async function generateMetadata({ params }: PageProps<"/[lang]/servers/[...name]">) {
  const p = await params;
  const name = p.name.map(decodeSegment).join("/");
  await connection(); // as in itemMeta
  if (!(await getServer(name))) notFound(); // a skill's name under /servers/ has no page either
  return itemMeta(name, p.lang);
}

export default async function ServerPage({ params }: PageProps<"/[lang]/servers/[...name]">) {
  const t = await getT();
  return (
    <Suspense fallback={<p className="min-h-screen pt-4 text-muted">{t.common.loading}</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

// A line whose answer comes from another site: it appears when the answer does.
const Later = ({ children }: { children: Promise<Awaited<ReactNode>> }) => <Suspense fallback={null}>{children}</Suspense>;

async function About({ server, base, lang, bot, none }: { server: Parameters<typeof getReadme>[0]; base: NonNullable<ReturnType<typeof readmeBase>>; lang: string; bot: boolean; none: string }) {
  const readme = await getReadme(server, !bot);
  if (!readme) return <p className="text-muted">{none}</p>;
  const doc = await docInLang(server.name, readme, lang, !bot);
  return (
    <TranslatedDoc
      original={<Readme md={readme} base={base} />}
      translated={doc.translated ? <Readme md={doc.md} base={base} /> : undefined}
      pending={doc.pending}
    />
  );
}

// Plain links on purpose: they are also how search engines get from one server to the next.
async function Similar({ name, title }: { name: string; title: string }) {
  const rows = await relatedTo(name).catch((e) => (console.error("similar servers not read", String(e)), []));
  if (!rows.length) return null;
  return (
    <div className="border-t border-line pt-5">
      <h2 className="mb-3 text-[15px] font-semibold">{title}</h2>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.name}>
            <Link href={itemPath(r.name, "mcp")} prefetch={false} className="group flex items-center gap-3">
              <ServerIcon icon={r.icon} name={r.name} title={r.title} size={32} />
              <span className="min-w-0">
                <span className="block truncate text-[14px] group-hover:underline group-hover:underline-offset-2">{r.title}</span>
                <span className="block truncate text-[12px] text-muted">{r.ownerName}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const ext = { target: "_blank", rel: "noopener noreferrer ugc nofollow" };
const SOURCE: Record<string, string> = { npm: "npm", pypi: "PyPI", mcpb: "MCPB", nuget: "NuGet", cargo: "crates.io" };

async function Detail({ params }: Pick<PageProps<"/[lang]/servers/[...name]">, "params">) {
  await connection(); // DB rows build Date objects: render at request time
  const name = (await params).name.map(decodeSegment).join("/");
  const [found, t, lang, bot] = await Promise.all([getServer(name), getT(), getLang(), isBot()]);
  const s = found && (await inLang([found], lang, !bot))[0];
  if (!s) notFound();
  const source = (r: string) => (r === "oci" ? t.item.dockerImage : (SOURCE[r] ?? r));

  const json = s.serverJson;
  const options = installOptions(json);
  const files = options.length ? [] : bundleFiles(json);
  const highSignals = s.signals.filter((x) => x.severity === "high").map((x) => x.message);
  const website = httpsOnly(s.websiteUrl);
  const repo = httpsOnly(s.repoUrl);
  const subfolder = (json.repository as { subfolder?: string } | undefined)?.subfolder;
  const base = readmeBase(s.repoUrl, subfolder);
  // Registry entries only: a server its maker added here takes its version from the package itself.
  const listed = bot || s.source !== "official" ? undefined : json.packages?.find((p) => (p.registryType === "npm" || p.registryType === "pypi") && p.version);
  // Not awaited: npm, PyPI and GitHub can take 4 seconds, and the page is on screen meanwhile.
  const old = listed?.version ? { type: listed.registryType === "npm" ? ("npm" as const) : ("pypi" as const), id: listed.identifier, version: listed.version } : null;
  const latest = old && newerRelease(old.type, old.id, old.version);
  const session = await getSession();
  const watchable = !bot && s.listed && (await watchEnabled()) && installedPackage(json) !== null;
  const watching = watchable && session ? (await watchedServers([s.name])).length > 0 : false;
  const canEdit = canEditServer(session?.user as { role?: string; githubLogin?: string } | undefined, s.name);

  const safe = safetyAnswer(s, t.safe, lang);
  const official = officialFor(s.name);
  const ko = lang === "ko" && koName(s.name, s.title);
  const guide = lang === "ko" ? guideFor(s.name) : undefined; // guides are in Korean only

  // What the risk check covered, so "no signals" never reads as "checked" when it wasn't.
  const remoteOnly = s.kinds.length > 0 && s.kinds.every((k) => k === "remote");
  const hasPkg = !!json.packages?.some((p) => p.registryType === "npm" || p.registryType === "pypi");
  // The package's version: the entry has a number of its own.
  const pkgVersion = json.packages?.find((p) => (p.registryType === "npm" || p.registryType === "pypi") && p.version)?.version ?? s.version;
  const checked = s.codeCheckedVersion === s.version && s.codeCheckedAt ? fmt(t.item.checkDone, { version: pkgVersion, date: dateLong(s.codeCheckedAt, lang) }) : null;
  // Asked of OSV every day, the code read or not (refreshVulns); only a fixed version can be asked about.
  const daily = json.packages?.some((p) => (p.registryType === "npm" || p.registryType === "pypi") && p.version && PINNED.test(p.version));
  const checks: [string, string][] = [
    [s.source === "official" ? t.item.checkRegistry : t.item.checkAdded, t.item.checkOk],
    [t.item.checkVulns, remoteOnly ? t.item.checkRemote : !hasPkg ? t.item.checkNoPkg : (checked ?? (daily ? t.item.checkDaily : t.item.checkPending))],
    [t.item.checkCode, remoteOnly ? t.item.checkRemote : !checked ? t.item.checkPending : s.codeRead ? checked : t.item.checkUnread],
  ];
  // Remote servers only: what it tells the agent about its tools.
  const tools = s.tools && "list" in s.tools && openRemote(json) ? s.tools : null;
  if (json.remotes?.length)
    checks.push([
      t.item.checkTools,
      tools && s.toolsCheckedAt ? fmt(t.item.toolsDone, { n: tools.total, date: dateLong(s.toolsCheckedAt, lang) })
        : !openRemote(json) || (s.tools && "why" in s.tools && s.tools.why === "login") ? t.item.toolsLogin
        : s.tools ? t.item.toolsFailed : t.item.checkPending,
    ]);
  const parts = popularityParts({ stars: s.stars, downloads: s.scoredDownloads ?? s.weeklyDownloads, updatedAt: s.registryUpdatedAt, domainVerified: domainVerified(s.name) });

  // Same shape as the details: a heading over a hairline, label and value in two columns. On phones it sits right under the signals.
  const checksBlock = (
    <div className="border-t border-line pt-5">
      <h2 className="mb-3 text-[15px] font-semibold">{t.item.checksTitle}</h2>
      <dl className="space-y-2.5 text-[13px]">
        {checks.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[104px_1fr] gap-3">
            <dt className="text-muted">{k}</dt>
            <dd className="min-w-0">{v}</dd>
          </div>
        ))}
      </dl>
      {/* Not on phones: the config file is on the computer. */}
      <Link href="/check#paste" prefetch={false} className="press btn btn-soft mt-5 w-full max-md:hidden">
        {t.item.checkMine}
      </Link>
      <Link href="/connect" prefetch={false} className="mt-3 block text-[13px] text-muted underline decoration-line underline-offset-2 hover:text-fg max-md:mt-5 md:text-center">
        {t.connect.link}
      </Link>
    </div>
  );

  const owner = website ?? repo;
  // Where the maker tools will be once its maker has signed in.
  const askMaker = !bot && !session && !s.makerVerifiedAt && makerLogin(s.name);
  // Only an answer from a verified maker is shown as theirs (an admin can only clear one).
  const makerNote = s.makerVerifiedAt && s.makerNote && (
    <div className="rounded-card bg-surface p-4">
      <h2 className="mb-1 text-[13px] font-semibold">{t.maker.noteTitle}</h2>
      <p className="whitespace-pre-line break-words text-[13px] text-muted">{s.makerNote}</p>
    </div>
  );
  const topics = topicsOf(s.name, s.title);
  // Added by DuoM, not by the registry: where the details come from.
  const addedFrom = s.source === "vendor" ? website : s.source === "known" ? repo : null;
  const meta: [string, React.ReactNode][] = [
    [t.item.metaCategory, t.categories[s.category]],
    ...(topics.length
      ? [[t.topics.metaTopic, <span key="t" className="flex flex-wrap gap-x-2">{topics.map((x) => <Link key={x.slug} href={`/topics/${x.slug}`} className="underline decoration-line underline-offset-2 hover:decoration-fg">{topicLabel(x, lang)}</Link>)}</span>] as [string, React.ReactNode]]
      : []),
    [t.item.metaRuns, s.kinds.map(runLabel).join(", ")],
    ...(s.duomInstalls >= 100 ? [[t.item.metaInstalls, fmt(t.item.installsValue, { n: num(s.duomInstalls, lang) })] as [string, React.ReactNode]] : []),
    ...(json.packages?.length
      ? [[t.item.metaPackage, <span key="p" className="font-mono text-[12px]">{json.packages.map((p) => `${source(p.registryType)} ${p.identifier}`).join(", ")}</span>] as [string, React.ReactNode]]
      : []),
    [t.item.metaDownloads, s.weeklyDownloads != null ? num(s.weeklyDownloads, lang) : <span key="d" className="text-muted">{remoteOnly ? t.item.downloadsRemote : !hasPkg ? t.item.checkNoPkg : t.item.downloadsNone}</span>],
    ...(s.stars != null ? [[t.item.metaStars, num(s.stars, lang)] as [string, React.ReactNode]] : []),
    [
      t.item.metaPopularity,
      <span key="pop">
        <Link href="/docs#popularity" className="underline decoration-line underline-offset-2 hover:decoration-fg">
          {Math.round(s.popularity)}
        </Link>
        <span className="block text-muted">
          {fmt(t.item.popularityParts, { s: Math.round(parts.stars), d: Math.round(parts.downloads), f: Math.round(parts.fresh), v: parts.domain })}
          {s.popularityCheckedAt && <> {fmt(t.item.popularityCounted, { date: dateLong(s.popularityCheckedAt, lang) })}</>}
        </span>
      </span>,
    ],
    [
      t.item.metaUpdated,
      <span key="u">
        {dateLong(s.registryUpdatedAt, lang)} <span className="text-muted">({ago(s.registryUpdatedAt, lang)})</span>
      </span>,
    ],
    [t.item.metaVersion, <span key="v" className="font-mono text-[12px]">{s.version}</span>],
    [t.item.metaLicense, s.license ?? t.item.licenseUnknown],
    [t.item.metaId, <span key="id" className="break-all font-mono text-[12px]">{s.name}</span>],
    [
      t.item.metaSource,
      addedFrom ? (
        <a key="src" href={addedFrom} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:decoration-fg">
          {s.source === "vendor" ? t.item.sourceVendor : t.item.sourceKnown}
        </a>
      ) : (
        s.source === "user" ? t.item.sourceUser : t.item.sourceRegistry
      ),
    ],
  ];

  return (
    <article className="fade-in space-y-6 pt-4">
      <Crumbs type="mcp" title={s.title} t={t} />
      <header className="space-y-5 pb-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
          <ServerIcon icon={s.icon} name={s.name} title={s.title} size={72} />
          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="page-title">{s.title}</h1>
            <div className="flex flex-wrap items-center gap-x-3 text-muted">
              {/* One link for the maker: their site if they list one, else the repository's owner. */}
              {owner ? (
                <a href={owner} {...ext} className="hover:text-fg">
                  {s.ownerName} ↗
                </a>
              ) : (
                <span>{s.ownerName}</span>
              )}
              {s.featured && <Official t={t} className="text-fg" />}
              {s.makerVerifiedAt && (
                <span className="flex items-center gap-1 text-fg" title={t.maker.verifiedTip}>
                  <Icon name="check" size={13} />
                  {t.maker.verified}
                </span>
              )}
              {repo && website && (
                <a href={repo} {...ext} className="hover:text-fg">
                  {t.item.repository}
                </a>
              )}
            </div>
          </div>
        </div>
        <Description s={s} t={t} />
        {canEdit && (
          <details className="text-[13px]">
            <summary className="w-fit cursor-pointer text-muted hover:text-fg">{t.maker.tools}</summary>
            <div className="mt-3 space-y-3">
              {s.source === "user" && s.repoUrl && (
                <Link href={`/submit?repo=${encodeURIComponent(s.repoUrl)}`} className="block w-fit text-muted underline underline-offset-2 hover:text-fg">
                  {t.maker.editItem}
                </Link>
              )}
              <IconEditor name={s.name} uploaded={s.iconSource === "upload"} />
              <NoteEditor name={s.name} note={s.makerNote} />
            </div>
          </details>
        )}
        {askMaker && (
          <details className="text-[13px]">
            <summary className="w-fit cursor-pointer text-muted hover:text-fg">{t.maker.yours}</summary>
            <p className="mt-3 text-pretty text-muted">{fmt(t.maker.yoursText, { login: askMaker })}</p>
            <SignInLink next={`${itemPath(s.name, "mcp")}#maker`} label={t.nav.signIn} className="press btn btn-sm btn-pill btn-soft mt-3" />
          </details>
        )}
      </header>

      <div className="grid gap-x-14 gap-y-10 md:grid-cols-[minmax(0,1fr)_280px] md:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_344px]">
        <section className="min-w-0 space-y-3">
          {/* What people come to ask, answered first; the signals and what was checked are in the sidebar (on phones, under the install panel). */}
          <div className="space-y-1.5 pb-6">
            <h2 className="text-[20px] font-semibold">{t.safe.title}</h2>
            <p className={`text-pretty text-[15px] ${s.signalLevel === "high" ? "text-sev-high" : ""}`}>{safe.found}</p>
            <p className="text-pretty text-[14px] text-muted">{safe.basis}</p>
            {/* Asks npm or PyPI for the signature: the line keeps its place meanwhile. Not for robots. */}
            {!bot && s.codeCheckedVersion === s.version && verifiable(json) && (
              <Suspense fallback={<div className="h-5" />}>
                <Verified item={s} />
              </Suspense>
            )}
            {official && (
              <p className="text-[14px]">
                <Link href={itemPath(official, "mcp")} className="underline decoration-line underline-offset-2 hover:decoration-fg">
                  {fmt(t.safe.own, { maker: vendorOf(official) ?? "" })}
                </Link>
              </p>
            )}
            {s.signals.length > 0 && (
              <p className="text-[14px] md:hidden">
                <a href="#risk" className="underline decoration-line underline-offset-2">{t.safe.see}</a>
              </p>
            )}
            {watchable && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3">
                <WatchToggle name={s.name} watching={watching} signedIn={!!session} />
                <p className="text-pretty text-[13px] leading-5 text-muted">{t.watch.hint}</p>
              </div>
            )}
          </div>
          {/* The placeholder keeps the install panel from jumping down when the file has been read. */}
          {s.codeRead && (
            <div className="pb-6">
              <Suspense fallback={<div className="h-[184px]" />}>
                <CodeSummary json={json} />
              </Suspense>
            </div>
          )}
          <h2 className="text-[20px] font-semibold">{ko ? `${ko} MCP ${t.item.install}` : t.item.install}</h2>
          {guide && (
            <p className="text-[14px]">
              <Link href={`/ko/guides/${guide.slug}`} className="underline decoration-line underline-offset-2 hover:decoration-fg">{guide.title}</Link>
            </p>
          )}
          {old && latest && (
            <Later>
              {latest.then((v) => v && (
                <p className="text-pretty text-[14px] text-muted">
                  {fmt(t.item.newerRelease, { listed: old.version, source: source(old.type), latest: v })}{" "}
                  <Link href={compareHref(old, { from: old.version, to: v })} prefetch={false} rel="nofollow" className="text-fg underline decoration-line underline-offset-2 hover:decoration-fg">
                    {t.code.compareNewer}
                  </Link>
                </p>
              ))}
            </Later>
          )}
          {options.length ? (
            <InstallPanel options={options} app={claudeApp(json, s.title)} highSignals={highSignals} />
          ) : files.length ? (
            <>
              <FilePanel files={files} highSignals={highSignals} />
              {owner && (
                <p className="text-[13px] text-muted">
                  <a href={owner} {...ext} className="underline decoration-line underline-offset-2 hover:text-fg">
                    {t.install.fileOther} ↗
                  </a>
                </p>
              )}
            </>
          ) : (
            <p className="text-muted">
              {t.item.noInstall}{" "}
              {repo && (
                <a href={repo} target="_blank" rel="noopener noreferrer" className="text-fg underline decoration-line underline-offset-2 hover:decoration-fg">
                  {t.item.noInstallRepo} ↗
                </a>
              )}
            </p>
          )}
          {/* For the maker, so it stays out of the way of someone installing. */}
          {old && latest && (
            <Later>
              {latest.then(async (v) => {
                if (!v) return null;
                const inRepo = base && (await repoServerVersion(base.raw, old.id, old.version, v));
                return (
                  <p className="text-pretty text-[13px] text-muted">
                    {inRepo && <>{fmt(t.item.repoAhead, { version: inRepo })} </>}
                    <a href="https://modelcontextprotocol.io/registry/quickstart" target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:text-fg">
                      {inRepo ? t.item.repoAheadMaker : t.item.newerReleaseMaker}
                    </a>
                  </p>
                );
              })}
            </Later>
          )}
          {options.length > 0 && (
            <BundleButton item={{ name: s.name, title: s.title, type: s.type, level: s.signalLevel }} />
          )}
          <div id="risk" className="scroll-mt-32 space-y-4 pt-10 md:hidden [&>div:first-child]:border-t-0 [&>div:first-child]:pt-0">
            {/* Without signals the answer at the top has said it. */}
            {s.signals.length > 0 && <SignalsPanel signals={s.signals} count={s.signalCount} level={s.signalLevel} type="mcp" kinds={s.kinds} codeRead={s.codeRead} />}
            {checksBlock}
            {makerNote}
          </div>
          <Suspense fallback={null}>
            <CodePanel json={json} tools={!!tools} />
          </Suspense>
          {tools && tools.total > 0 && <ToolList tools={tools} />}
          <h2 className="pt-10 text-[20px] font-semibold">{t.item.about}</h2>
          {base ? (
            <Suspense fallback={<p className="min-h-[60vh] text-muted">{t.common.loading}</p>}>
              <About server={{ ...s, subfolder }} base={base} lang={lang} bot={bot} none={t.item.noReadme} />
            </Suspense>
          ) : (
            <p className="text-muted">{t.item.githubOnly}</p>
          )}
        </section>

        <aside className="min-w-0 space-y-7 md:row-span-2">
          <div className="hidden space-y-4 md:block [&>div:first-child]:border-t-0 [&>div:first-child]:pt-0">
  <SignalsPanel
              signals={s.signals}
              count={s.signalCount}
              level={s.signalLevel}
              type="mcp"
              kinds={s.kinds}
              codeRead={s.codeRead}
            />
            {makerNote}
          </div>
          {/* The sidebar is headings over a hairline, the risk signals included (AGENTS.md, Borders). */}
          <div className="hidden md:block">{checksBlock}</div>
          <div className="border-t border-line pt-5">
            <h2 className="mb-3 text-[15px] font-semibold">{t.item.details}</h2>
            <dl className="space-y-2.5 text-[13px]">
              {meta.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[104px_1fr] gap-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="min-w-0">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-[13px] text-muted">
              <a href={`/report?item=${encodeURIComponent(s.name)}`} rel="nofollow" className="underline decoration-line underline-offset-2 hover:text-fg">
                {t.item.report}
              </a>
            </p>
          </div>
          <Suspense fallback={null}>
            <Similar name={s.name} title={t.item.similar} />
          </Suspense>
          {/* Anyone can copy the badge code: the badge names its server (lib/badge.ts), so a copy on another README shows whose result it is. */}
          <div className="border-t border-line pt-5">
            <h2 className="mb-1 text-[15px] font-semibold">{t.item.badge}</h2>
            <p className="mb-3 text-[13px] text-muted">{t.item.badgeNote}</p>
            <details>
              <summary className="w-fit cursor-pointer list-none rounded-sm [&::-webkit-details-marker]:hidden">
                {/* eslint-disable-next-line @next/next/no-img-element -- our own SVG, shown as it will look in a README */}
                <img src={`/badge/${itemPath(s.name, "mcp").slice("/servers/".length)}`} alt={t.item.badge} height={20} />
              </summary>
              <div className="mt-3">
                <Code wrap text={`[![DuoM](${SITE}/badge/${itemPath(s.name, "mcp").slice("/servers/".length)})](${SITE}${itemPath(s.name, "mcp")})`} />
              </div>
            </details>
          </div>
        </aside>
        <div className="min-w-0 md:col-start-1">
          <Suspense fallback={null}>
            <Reviews item={s.name} />
          </Suspense>
        </div>
      </div>
      {!bot && (
        <div className="mt-16 max-w-3xl empty:hidden">
          <Suspense fallback={null}>
            <Taste skip={s.name} />
          </Suspense>
        </div>
      )}
      <div className="mt-16 empty:hidden sm:mt-24">
        <SignInBand next={itemPath(s.name, "mcp")} />
      </div>
    </article>
  );
}
