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
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.signIn, robots: { index: false } };
}

export default function SignInPage({ searchParams }: PageProps<"/[lang]/sign-in">) {
  return <AuthPage kind="in" searchParams={searchParams} />;
}

// The sign-in and sign-up pages: one narrow column, the mark and name on top, the form, then the terms line.
export async function AuthPage({ kind, searchParams }: { kind: "in" | "up"; searchParams: PageProps<"/[lang]/sign-in">["searchParams"] }) {
  const t = await getT();
  return (
    <div className="mx-auto max-w-[380px] space-y-8 pb-16 pt-6 sm:pt-12">
      <div className="flex items-center justify-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-symbol-white.png" alt="" width={106} height={120} className="logo-dark h-9 w-auto" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-symbol-black.png" alt="" width={106} height={120} className="logo-light hidden h-9 w-auto" />
        <span className="font-display text-[34px] font-semibold leading-none tracking-[-0.03em]">DuoM</span>
      </div>
      <Suspense fallback={<div className="h-96" />}>
        <Form kind={kind} searchParams={searchParams} />
      </Suspense>
      <p className="text-center text-[12px] leading-relaxed text-muted">
        {rich(t.signIn.agree, {
          terms: (
            <Link href="/terms" className="underline">
              {t.signIn.terms}
            </Link>
          ),
          privacy: (
            <Link href="/privacy" className="underline">
              {t.signIn.privacy}
            </Link>
          ),
        })}
      </p>
    </div>
  );
}

async function Form({ kind, searchParams }: { kind: "in" | "up"; searchParams: PageProps<"/[lang]/sign-in">["searchParams"] }) {
  const { next, mode } = await searchParams;
  const to = safeNext(typeof next === "string" ? next : null);
  if (await getSession()) redirect(to);
  // Old links (/sign-in?mode=up) go to the sign-up page.
  if (kind === "in" && mode === "up") redirect(`/sign-up${to !== "/" ? `?next=${encodeURIComponent(to)}` : ""}`);
  return <SignInForm github={githubConfigured()} google={googleConfigured()} mail={mailConfigured()} next={to} kind={kind} turnstile={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />;
}
