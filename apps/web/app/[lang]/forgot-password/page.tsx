import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getT } from "@/lib/i18n/server";
import { mailConfigured } from "@/lib/mail";
import { ForgotForm } from "@/app/auth-buttons";

export async function generateMetadata() {
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.forgot, robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const t = await getT();
  return (
    <div className="mx-auto max-w-[400px] space-y-6 pt-12">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold">{t.signIn.forgotH1}</h1>
        <p className="text-[14px] text-muted">{t.signIn.forgotSub}</p>
      </div>
      <Suspense fallback={<div className="h-32" />}>
        <Form />
      </Suspense>
      <p className="text-center text-[13px]">
        <Link href="/sign-in" className="text-muted underline hover:text-fg">
          {t.signIn.backToSignIn}
        </Link>
      </p>
    </div>
  );
}

async function Form() {
  await connection(); // mail settings are read at request time
  if (!mailConfigured()) redirect("/sign-in"); // no mail provider: nothing could be sent
  return <ForgotForm />;
}
