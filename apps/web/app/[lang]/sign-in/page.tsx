import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession, githubConfigured, googleConfigured } from "@/lib/auth";
import { safeNext } from "@/lib/format";
import { mailConfigured } from "@/lib/mail";
import { rich } from "@/lib/i18n/rich";
import { getT } from "@/lib/i18n/server";
import { SignInForm } from "@/app/auth-buttons";

export async function generateMetadata() {
  return { title: (await getT()).meta.signIn };
}

export default async function SignInPage({ searchParams }: PageProps<"/[lang]/sign-in">) {
  const t = await getT();
  const s = t.signIn;
  return (
    <div className="mx-auto grid max-w-[960px] overflow-hidden rounded-[24px] border border-line md:mt-10 md:grid-cols-[1fr_1.1fr]">
      {/* What an account adds: shown beside the form on wide screens, above it on phones. */}
      <aside className="space-y-6 bg-surface p-7 md:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-wordmark-dark.png" alt="DuoM" width={480} height={115} className="logo-dark h-8 w-auto" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-wordmark-light.png" alt="DuoM" width={480} height={115} className="logo-light hidden h-8 w-auto" />
        <div className="space-y-2">
          <h1 className="text-[24px] font-semibold leading-tight">{s.h1}</h1>
          <p className="text-[14px] text-muted">{s.sub}</p>
        </div>
        <ul className="hidden space-y-4 md:block">
          {s.perks.map(([title, body]) => (
            <li key={title} className="flex gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-fg text-[12px] text-bg">✓</span>
              <span>
                <span className="block text-[14px] font-medium">{title}</span>
                <span className="block text-[13px] text-muted">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </aside>
      <section className="space-y-6 p-7 md:p-10">
        <Suspense fallback={<div className="h-96" />}>
          <Form searchParams={searchParams} />
        </Suspense>
        <p className="text-center text-[12px] text-muted">
          {rich(s.agree, {
            terms: (
              <Link href="/terms" className="underline">
                {s.terms}
              </Link>
            ),
            privacy: (
              <Link href="/privacy" className="underline">
                {s.privacy}
              </Link>
            ),
          })}
        </p>
      </section>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/[lang]/sign-in">["searchParams"] }) {
  const { next, mode } = await searchParams;
  const to = safeNext(typeof next === "string" ? next : null);
  if (await getSession()) redirect(to);
  return <SignInForm github={githubConfigured()} google={googleConfigured()} mail={mailConfigured()} next={to} initial={mode === "up" ? "up" : "in"} />;
}
