import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { safeNext } from "@/lib/format";
import { getT } from "@/lib/i18n/server";
import { mailConfigured } from "@/lib/mail";
import { ForgotForm, SignInLink } from "@/app/auth-buttons";
import { AuthFrame } from "@/app/auth-frame";

export async function generateMetadata() {
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.forgot, robots: { index: false } };
}

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/[lang]/forgot-password">) {
  const t = await getT();
  return (
    <AuthFrame>
      <div className="space-y-3">
        <h1 className="page-title">{t.signIn.forgotH1}</h1>
        <p className="text-pretty text-[15px] leading-relaxed text-muted">{t.signIn.forgotSub}</p>
      </div>
      <Suspense fallback={<div className="h-32" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/[lang]/forgot-password">["searchParams"] }) {
  await connection(); // mail settings are read at request time
  if (!mailConfigured()) redirect("/sign-in"); // no mail provider: nothing could be sent
  const [{ next }, t] = await Promise.all([searchParams, getT()]);
  const to = safeNext(typeof next === "string" ? next : null);
  return (
    <>
      <ForgotForm next={to} />
      <p className="text-[14px]">
        <SignInLink next={to} label={t.signIn.backToSignIn} className="text-muted underline hover:text-fg" />
      </p>
    </>
  );
}
