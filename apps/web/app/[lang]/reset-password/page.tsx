import { Suspense } from "react";
import { getT } from "@/lib/i18n/server";
import { ResetForm } from "@/app/auth-buttons";

export async function generateMetadata() {
  return { title: (await getT()).meta.forgot };
}

export default async function ResetPasswordPage({ searchParams }: PageProps<"/[lang]/reset-password">) {
  const t = await getT();
  return (
    <div className="mx-auto max-w-[400px] space-y-6 pt-12">
      <h1 className="text-center text-2xl font-semibold">{t.signIn.resetH1}</h1>
      <Suspense fallback={<div className="h-48" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/[lang]/reset-password">["searchParams"] }) {
  const { token, error } = await searchParams;
  return <ResetForm token={!error && typeof token === "string" && token ? token : null} />;
}
