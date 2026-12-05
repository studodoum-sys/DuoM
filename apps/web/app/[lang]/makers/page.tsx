import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { getLang, getT } from "@/lib/i18n/server";
import { Code } from "@/app/code";
import { RequestForm } from "@/app/request-form";
import { MAKERS } from "./content";

export async function generateMetadata() {
  return { title: (await getT()).meta.makers };
}

const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="text-xl font-semibold tracking-[-0.01em]">{children}</h2>;

export default async function MakersPage() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const c = MAKERS[lang];
  return (
    <div className="fade-in mx-auto max-w-[960px] space-y-14 pt-6 pb-10">
      <header className="max-w-[720px] space-y-3">
        <h1 className="text-3xl font-semibold tracking-[-0.02em]">{t.makers.h1}</h1>
        <p className="text-[16px] leading-7 text-muted">{c.lead}</p>
      </header>

      <section className="space-y-5">
        <H2>{c.pathsTitle}</H2>
        <div className="grid gap-4 md:grid-cols-2">
          {c.paths.map((p) => (
            <div key={p.tag} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5">
              <div className="space-y-1.5">
                <span className="inline-block rounded-full border border-accent/40 px-2.5 text-[12px] font-medium leading-6 text-accent">{p.tag}</span>
                <h3 className="text-[17px] font-semibold">{p.title}</h3>
              </div>
              <ol className="space-y-2.5 text-[14px] leading-6">
                {p.steps.map((s, i) => (
                  <li key={s} className="flex gap-3">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-line text-[11px] font-semibold tabular-nums">{i + 1}</span>
                    <span className="text-muted">{s}</span>
                  </li>
                ))}
              </ol>
              {p.code && <Code text={p.code} />}
              <p className="mt-auto border-t border-line pt-3 text-[13px] leading-6 text-muted">{p.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <H2>{c.shownTitle}</H2>
        <div className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2">
          {c.shown.map((s) => (
            <div key={s.title} className="space-y-1.5 bg-bg p-5">
              <h3 className="text-[15px] font-semibold">{s.title}</h3>
              <p className="text-[14px] leading-6 text-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <List title={c.nowTitle} items={c.now} mark="✓" />
        <List title={c.soonTitle} items={c.soon} mark="◷" />
      </section>

      <section className="grid gap-6 rounded-card border border-line bg-surface p-6 md:grid-cols-[1fr_1.2fr]">
        <div className="space-y-2">
          <H2>{c.joinTitle}</H2>
          <p className="text-[14px] leading-6 text-muted">{t.makers.join}</p>
        </div>
        <Suspense fallback={<div className="h-80" />}>
          <Form placeholder={t.makers.placeholder} done={t.makers.done} />
        </Suspense>
      </section>
    </div>
  );
}

function List({ title, items, mark }: { title: string; items: string[]; mark: string }) {
  return (
    <div className="space-y-3 rounded-card border border-line p-5">
      <h2 className="text-[15px] font-semibold">{title}</h2>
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
