import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { rich } from "@/lib/i18n/rich";
import { getT } from "@/lib/i18n/server";
import { CONTACT_EMAIL } from "@/lib/site";
import { RequestForm } from "@/app/request-form";
import { Split } from "@/app/split";

export async function generateMetadata() {
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.report, robots: { index: false } };
}

export default async function ReportPage({ searchParams }: PageProps<"/[lang]/report">) {
  const t = await getT();
  return (
    <Split
      side={
        <div className="space-y-3 text-pretty text-[14px] leading-6 text-muted">
          <h1 className="page-title text-fg">{t.report.h1}</h1>
          <p className="text-[15px] leading-relaxed">{t.report.body}</p>
          <p>{t.request.responseTime}</p>
          <p>
            {rich(t.report.orEmail, {
              email: (
                <a href={`mailto:${CONTACT_EMAIL}`} className="break-words text-fg underline underline-offset-2">
                  {CONTACT_EMAIL}
                </a>
              ),
            })}
          </p>
        </div>
      }
    >
      <div className="max-w-[640px]">
        <Suspense fallback={<div className="h-[560px]" />}>
          <Form searchParams={searchParams} placeholder={t.report.placeholder} done={t.report.done} />
        </Suspense>
      </div>
    </Split>
  );
}

// ?item= (the detail pages link here with it) and, when signed in, the email are filled in.
async function Form({ searchParams, placeholder, done }: { searchParams: PageProps<"/[lang]/report">["searchParams"]; placeholder: string; done: string }) {
  const [{ item: raw }, session] = await Promise.all([searchParams, getSession()]);
  const item = typeof raw === "string" ? raw : undefined;
  return <RequestForm key={item} kind="report" item={item} email={session?.user.email} placeholder={placeholder} done={done} />;
}
