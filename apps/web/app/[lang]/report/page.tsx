import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { rich } from "@/lib/i18n/rich";
import { getT } from "@/lib/i18n/server";
import { RequestForm } from "@/app/request-form";

export async function generateMetadata() {
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.report, robots: { index: false } };
}

export default async function ReportPage({ searchParams }: PageProps<"/[lang]/report">) {
  const t = await getT();
  const contact = process.env.CONTACT_EMAIL;
  return (
    <div className="mx-auto max-w-[640px] space-y-6 pt-8">
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">{t.report.h1}</h1>
        <p className="text-muted">{t.report.body}</p>
        <p className="text-[13px] text-muted">{t.request.responseTime}</p>
      </div>
      <Suspense fallback={<div className="h-[560px]" />}>
        <Form searchParams={searchParams} placeholder={t.report.placeholder} done={t.report.done} />
      </Suspense>
      {contact && (
        <p className="text-[13px] text-muted">
          {rich(t.report.orEmail, {
            email: (
              <a href={`mailto:${contact}`} className="text-fg underline">
                {contact}
              </a>
            ),
          })}
        </p>
      )}
    </div>
  );
}

// ?item= (the detail pages link here with it) and, when signed in, the email are filled in.
async function Form({ searchParams, placeholder, done }: { searchParams: PageProps<"/[lang]/report">["searchParams"]; placeholder: string; done: string }) {
  const [{ item }, session] = await Promise.all([searchParams, getSession()]);
  return <RequestForm kind="report" item={typeof item === "string" ? item : undefined} email={session?.user.email} placeholder={placeholder} done={done} />;
}
