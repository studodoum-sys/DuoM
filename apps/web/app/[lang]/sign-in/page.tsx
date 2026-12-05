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
  return (
    <div className="mx-auto max-w-[400px] space-y-6 pt-12">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold">{t.signIn.h1}</h1>
        <p className="text-[14px] text-muted">{t.signIn.sub}</p>
      </div>
      <Suspense fallback={<div className="h-64" />}>
        <Form searchParams={searchParams} />
      </Suspense>
      <p className="text-center text-[12px] text-muted">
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

async function Form({ searchParams }: { searchParams: PageProps<"/[lang]/sign-in">["searchParams"] }) {
  const { next } = await searchParams;
  const to = safeNext(typeof next === "string" ? next : null);
  if (await getSession()) redirect(to);
  return <SignInForm github={githubConfigured()} google={googleConfigured()} mail={mailConfigured()} next={to} />;
}
