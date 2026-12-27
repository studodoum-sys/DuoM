import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import { headers } from "next/headers";
import { type ReactNode, Suspense } from "react";
import { SEV } from "@/app/advisory-links";
import { CodeLink, Rows, Values } from "@/app/code-values";
import { type Kind, KINDS } from "@/lib/abilities-shared";
import { isBot } from "@/lib/bot";
import { canText, type Changes, telling, wordDiff } from "@/lib/changes";
import { clientIp } from "@/lib/client-ip";
import { compare, READS_A_MINUTE, versionsOf } from "@/lib/compare";
import { count } from "@/lib/count";
import { fmt, langAlternates } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/en";
import { getLang, getT } from "@/lib/i18n/server";
import { hit } from "@/lib/limit";
import type { Reading } from "@/lib/reading";
import { SITE } from "@/lib/site";
import { compareHref, type PackageName, parsePackage, pickVersions } from "@/lib/versions";

type Search = PageProps<"/[lang]/compare">["searchParams"];

export async function generateMetadata({ searchParams }: { searchParams: Search }) {
  const [t, lang, q] = await Promise.all([getT(), getLang(), searchParams]);
  // One page for search engines, not one for each pair of versions.
  return { title: t.compare.title, description: t.compare.description, alternates: langAlternates("/compare", lang), ...(q.package && { robots: { index: false } }) };
}

export default async function ComparePage({ searchParams }: { searchParams: Search }) {
  const { compare: c, common } = await getT();
  return (
    <div className="max-w-[1000px] pb-10 pt-2 sm:pt-6">
      <h1 className="page-title">{c.h1}</h1>
      <p className="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-muted">{c.lead}</p>
      <Suspense fallback={<p className="mt-8 min-h-[60vh] text-muted">{common.loading}</p>}>
        <Desk searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
const EXAMPLES: (PackageName & { from: string; to: string })[] = [
  { type: "npm", id: "@modelcontextprotocol/server-filesystem", from: "2025.3.28", to: "2025.8.21" },
  { type: "pypi", id: "mcp-server-git", from: "0.6.2", to: "2026.12.18" },
];
const label = "block text-[13px] font-medium";
const field = "h-11 w-full min-w-0 rounded-field border border-line bg-bg px-3 text-[15px] sm:text-[14px]";

async function Desk({ searchParams }: { searchParams: Search }) {
  await connection();
  const [q, t, h] = await Promise.all([searchParams, getT(), headers()]);
  const c = t.compare;
  // Compare or a link was pressed on this site, before or after the page was ready; an address opened from outside was not.
  // Safari before 16.4 does not say, so there it goes by the page the visitor was on.
  const from = h.get("sec-fetch-site");
  const pressed = from ? from === "same-origin" : !!h.get("referer")?.startsWith(SITE);
  const text = one(q.package)?.slice(0, 300);
  const pkg = text ? parsePackage(text) : null;
  const versions = pkg && (await versionsOf(pkg.type, pkg.id));
  const picked = versions && pickVersions(versions, one(q.from) ?? pkg.version, one(q.to));
  const wrong = !text ? null : !pkg ? c.badName : !versions ? c.notFound : !picked?.from ? c.oneVersion : picked.from === picked.to ? c.same : null;
  const select = (name: "from" | "to", text: string, value: string, list: string[]) => (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={name} className={label}>{text}</label>
      {/* key: a new package brings its own versions, so the box starts over on them. */}
      <select key={`${pkg?.id} ${value}`} id={name} name={name} defaultValue={value} className={`${field} font-mono`}>
        {list.map((v) => <option key={v}>{v}</option>)}
      </select>
    </div>
  );
  return (
    <>
      <Form action="/compare" className="mt-8 space-y-4">
        {/* Pressed a second time with the same versions ("press Compare", "try again"), the address has to change: the router does not always show a new answer to the same one. */}
        {text && !q.again && <input type="hidden" name="again" value="1" />}
        <div className={`grid gap-4 ${picked?.from ? "sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1fr)_auto]" : "sm:grid-cols-[minmax(0,1fr)_auto]"} sm:items-end`}>
          <div className="min-w-0 space-y-1.5">
            <label htmlFor="package" className={label}>{c.package}</label>
            <input key={text} id="package" name="package" required defaultValue={text} placeholder={c.placeholder} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={!!wrong && !picked} aria-describedby={wrong ? "wrong" : undefined} className={`${field} font-mono placeholder:font-sans placeholder:text-muted`} />
          </div>
          {versions && picked?.from && (
            <>
              {select("from", c.from, picked.from, versions.list)}
              {select("to", c.to, picked.to, versions.list)}
            </>
          )}
          <button type="submit" className="btn btn-main btn-lg">{c.go}</button>
        </div>
        {wrong && <p id="wrong" role="alert" className="text-[14px]">{wrong}</p>}
        {!text && (
          <p className="text-[14px] text-muted">
            {c.examples}{" "}
            {EXAMPLES.map((e, i) => (
              <span key={e.id}>
                {i > 0 && ", "}
                <Link href={compareHref(e, e)} prefetch={false} rel="nofollow" className="text-fg underline decoration-line underline-offset-2 hover:decoration-fg">
                  {e.id} {e.from} → {e.to}
                </Link>
              </span>
            ))}
          </p>
        )}
      </Form>
      {pkg && picked?.from && !wrong && (
        <Suspense key={`${pkg.type}:${pkg.id} ${picked.from} ${picked.to} ${pressed}`} fallback={<p role="status" className="mt-14 min-h-[60vh] text-muted">{c.loading}</p>}>
          <Result pkg={pkg} from={picked.from} to={picked.to} pressed={pressed} />
        </Suspense>
      )}
    </>
  );
}

const h2 = "text-[20px] font-semibold tracking-[-0.01em]";

async function Result({ pkg, from, to, pressed }: { pkg: PackageName; from: string; to: string; pressed: boolean }) {
  const [t, bot, h] = await Promise.all([getT(), isBot(), headers()]);
  const c = t.compare;
  // Reading code is this site's most expensive answer, and everyone else waits while it happens. Opening an address gets only what has
  // been read before; pressing Compare or a link here reads the rest. On 2026-12-27 copiers opened 740 such addresses under browsers' names, and
  // nobody came to one from inside the site.
  const r = await compare(pkg.type, pkg.id, from, to, () => pressed && !bot && hit(`read:${clientIp(h)}`, READS_A_MINUTE));
  if (typeof r === "string") return <p role="alert" className="mt-14 max-w-[68ch] text-pretty">{r === "busy" && !pressed ? c.press : c[r]}</p>;
  if (!bot) count("diff:web");
  const { a, b, changes: x } = r;
  if (!a.files || !b.files) return <p className="mt-14 max-w-[68ch] text-pretty">{c.noCode}</p>;
  const added = rowsOf(b, x.added, t);
  const removed = rowsOf(a, x.removed, t);
  const tools = x.tools.added.length + x.tools.removed.length + x.tools.renamed.length + x.tools.changed.length > 0;
  const deps = x.deps.added.length + x.deps.removed.length > 0;
  return (
    <div className="mt-14 space-y-12">
      <First x={x} b={b} t={t} />
      {added.length > 0 && (
        <section className="space-y-4">
          <h2 className={h2}>{fmt(c.added, { version: b.version })}</h2>
          <Rows rows={added} />
        </section>
      )}
      {tools && <Tools x={x} b={b} t={t} />}
      {removed.length > 0 && (
        <section className="space-y-4">
          <h2 className={h2}>{fmt(c.removed, { version: b.version })}</h2>
          <Rows rows={removed} />
        </section>
      )}
      {deps && (
        <section className="space-y-4">
          <h2 className={h2}>{c.deps}</h2>
          <p className="break-words font-mono text-[12px] leading-6">
            {x.deps.added.map((d) => <ins key={d} className="mr-4 inline-block no-underline">+ {d}</ins>)}
            {x.deps.removed.map((d) => <del key={d} className="mr-4 inline-block text-muted no-underline">− {d}</del>)}
          </p>
        </section>
      )}
      {!added.length && !removed.length && !tools && !deps && <p>{c.nothing}</p>}
      <p className="max-w-[68ch] text-pretty text-[13px] text-muted">
        {c.note} ({a.version}: {fmt(c.files, { n: a.files })}, {b.version}: {fmt(c.files, { n: b.files })})
      </p>
    </div>
  );
}

const rowsOf = (r: Reading, found: Pick<Reading, Kind>, t: Dict) =>
  KINDS.flatMap((k): [string, ReactNode][] => (found[k].length ? [[t.code.kinds[k], <Values key={k} r={r} kind={k} found={found[k]} t={t} />]] : []));

function First({ x, b, t }: { x: Changes; b: Reading; t: Dict }) {
  const c = t.compare;
  const lines = telling(x, t);
  return (
    <section className="rounded-card bg-surface p-5 sm:p-7">
      <h2 className={h2}>{c.first}</h2>
      {lines.length ? (
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
          {lines.map((l, i) => (
            <li key={i} className="break-words">
              {l.severity && <span className={`font-medium ${SEV[l.severity]}`}>{t.signals.severity[l.severity]} </span>}
              {l.at ? <CodeLink r={b} at={l.at}>{l.text}</CodeLink> : l.text}
              {l.evidence && <span className="block text-[12px] text-muted">{l.evidence}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-pretty text-muted">{c.firstNone}</p>
      )}
    </section>
  );
}

function Tools({ x, b, t }: { x: Changes; b: Reading; t: Dict }) {
  const c = t.compare;
  const reworded = x.tools.changed.filter((k) => k.description || k.readOnly);
  const h3 = "text-[15px] font-semibold";
  return (
    <section className="space-y-8">
      <h2 className={h2}>{c.tools}</h2>
      {x.tools.added.length > 0 && (
        <div>
          <h3 className={h3}>{fmt(c.toolsAdded, { n: x.tools.added.length })}</h3>
          <Folded
            t={t}
            items={x.tools.added.map((k) => (
              <li key={k.name} className="py-2.5">
                <p className="break-all font-mono text-[13px]"><CodeLink r={b} at={k.at}>{k.name}</CodeLink></p>
                {k.description && <p className="mt-0.5 line-clamp-3 break-words text-[13px] leading-5 text-muted">{k.description}</p>}
                {k.can.length > 0 && <p className="mt-0.5 text-[13px] leading-5">{canText(k.can, t)}</p>}
              </li>
            ))}
          />
        </div>
      )}
      {reworded.length > 0 && (
        <div>
          <h3 className={h3}>{fmt(c.toolsChanged, { n: reworded.length })}</h3>
          <Folded
            t={t}
            items={reworded.map((k) => (
              <li key={k.name} className="py-2.5">
                <p className="break-all font-mono text-[13px]"><CodeLink r={b} at={k.at}>{k.name}</CodeLink></p>
                {k.readOnly && <p className="mt-0.5 text-[13px] leading-5">{k.readOnly.after ? c.readOnlyOn : k.readOnly.before ? c.readOnlyOff : null}</p>}
                {k.description && (
                  <p className="mt-0.5 break-words text-[13px] leading-6 text-muted">
                    {wordDiff(k.description.before, k.description.after).map((w, i) =>
                      w.is === "added" ? <ins key={i} className="rounded-sm bg-surface px-1 text-fg no-underline">{w.text} </ins> : w.is === "removed" ? <del key={i} className="opacity-70">{w.text} </del> : <span key={i}>{w.text} </span>,
                    )}
                  </p>
                )}
              </li>
            ))}
          />
        </div>
      )}
      {x.tools.renamed.length > 0 && (
        <div>
          <h3 className={h3}>{fmt(c.toolsRenamed, { n: x.tools.renamed.length })}</h3>
          <ul className="mt-2 space-y-1 break-words font-mono text-[13px] leading-6">
            {x.tools.renamed.map((k) => (
              <li key={k.after}>
                <span className="text-muted">{k.before} →</span> <CodeLink r={b} at={k.at}>{k.after}</CodeLink>
              </li>
            ))}
          </ul>
        </div>
      )}
      {x.tools.removed.length > 0 && (
        <div>
          <h3 className={h3}>{fmt(c.toolsRemoved, { n: x.tools.removed.length })}</h3>
          <p className="mt-2 break-words font-mono text-[13px] leading-6 text-muted">{x.tools.removed.join(", ")}</p>
        </div>
      )}
    </section>
  );
}

function Folded({ items, t }: { items: ReactNode[]; t: Dict }) {
  const rest = items.slice(8);
  return (
    <>
      <ul className="mt-1 divide-y divide-line">{items.slice(0, 8)}</ul>
      {rest.length > 0 && (
        <details className="border-t border-line">
          <summary className="w-fit cursor-pointer py-3 text-[13px] text-muted hover:text-fg">{fmt(t.item.toolsMore, { n: rest.length })}</summary>
          <ul className="divide-y divide-line">{rest}</ul>
        </details>
      )}
    </>
  );
}
