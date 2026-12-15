import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { Code } from "@/app/code";
import { RequestForm } from "@/app/request-form";
import { DocsToc } from "../docs/toc";
import { MAKERS } from "./content";

export async function generateMetadata() {
  return { title: (await getT()).meta.makers, alternates: langAlternates("/makers", await getLang()) };
}

export default async function MakersPage() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const c = MAKERS[lang];
  const [mcp, skill] = c.paths;
  const toc: [string, string][] = [
    ["mcp", mcp.tag],
    ["skill", skill.tag],
    ["shown", c.shownTitle],
    ["now", c.nowTitle],
    ["soon", c.soonTitle],
    ["join", c.joinTitle],
  ];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 pt-4 pb-10 lg:grid-cols-[220px_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-[89px] lg:self-start">
        <DocsToc items={toc} />
      </div>
      <article className="max-w-3xl space-y-12">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-[-0.02em]">{t.makers.h1}</h1>
          <p className="text-[16px] leading-7 text-muted">{c.lead}</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-3 py-2 text-[14px] text-muted">
            <Link href="/submit" className="press inline-flex h-10 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-on-accent hover:opacity-90">
              {t.submit.h1}
            </Link>
            {t.submit.cta}
          </p>
          <p className="text-[13px] text-muted">{c.pathsTitle}: {mcp.tag} · {skill.tag}</p>
        </header>

        {[
          ["mcp", mcp],
          ["skill", skill],
        ].map(([id, p]) => {
          const path = p as (typeof c.paths)[number];
          return (
            <Sec key={id as string} id={id as string} title={path.title} tag={path.tag}>
              <ol className="space-y-2.5 text-[14px] leading-6">
                {path.steps.map((s, i) => (
                  <li key={s} className="flex gap-3">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-line text-[11px] font-semibold tabular-nums">{i + 1}</span>
                    <span className="text-muted">{s}</span>
                  </li>
                ))}
              </ol>
              {path.code && <Code text={path.code} />}
              <p className="rounded-card border border-line bg-surface px-4 py-3 text-[13px] leading-6 text-muted">{path.note}</p>
            </Sec>
          );
        })}

        <Sec id="shown" title={c.shownTitle}>
          <div className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2">
            {c.shown.map((s) => (
              <div key={s.title} className="space-y-1.5 bg-bg p-5">
                <h3 className="text-[15px] font-semibold">{s.title}</h3>
                <p className="text-[14px] leading-6 text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </Sec>

        <Sec id="now" title={c.nowTitle}>
          <List items={c.now} mark="✓" />
        </Sec>
        <Sec id="soon" title={c.soonTitle}>
          <List items={c.soon} mark="◷" />
        </Sec>

        <Sec id="join" title={c.joinTitle}>
          <p className="text-[14px] leading-6 text-muted">{t.makers.join}</p>
          <Suspense fallback={<div className="h-80" />}>
            <Form placeholder={t.makers.placeholder} done={t.makers.done} />
          </Suspense>
        </Sec>
      </article>
    </div>
  );
}

function Sec({ id, title, tag, children }: { id: string; title: string; tag?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16 space-y-4 lg:scroll-mt-6">
      <div className="space-y-1.5">
        {tag && <span className="inline-block rounded-full border border-accent/40 px-2.5 text-[12px] font-medium leading-6 text-accent">{tag}</span>}
        <h2 className="text-xl font-semibold tracking-[-0.01em]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function List({ items, mark }: { items: string[]; mark: string }) {
  return (
    <div className="rounded-card border border-line p-5">
      <ul className="space-y-2 text-[14px] leading-6">
        {items.map((x) => (
          <li key={x} className="flex gap-2.5">
            <span className="shrink-0 text-accent" aria-hidden>
              {mark}
            </span>
            <span className="text-muted">{x}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Signed in: the email is filled in.
async function Form({ placeholder, done }: { placeholder: string; done: string }) {
  const session = await getSession();
  return <RequestForm kind="waitlist" email={session?.user.email} placeholder={placeholder} done={done} />;
}
