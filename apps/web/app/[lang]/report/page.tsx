import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { rich } from "@/lib/i18n/rich";
import { getT } from "@/lib/i18n/server";
import { RequestForm } from "@/app/request-form";
import { Split } from "@/app/split";

export async function generateMetadata() {
  // A form, not content: item pages link here with ?next= / ?item=, so each would show up as a duplicate.
  return { title: (await getT()).meta.report, robots: { index: false } };
}

export default async function ReportPage({ searchParams }: PageProps<"/[lang]/report">) {
  const t = await getT();
  const contact = process.env.CONTACT_EMAIL;
  return (
    <Split
      side={
        <div className="space-y-3 text-pretty text-[14px] leading-6 text-muted">
          <h1 className="page-title text-fg">{t.report.h1}</h1>
          <p className="text-[15px] leading-relaxed">{t.report.body}</p>
          <p>{t.request.responseTime}</p>
          {contact && (
            <p>
              {rich(t.report.orEmail, {
                email: (
                  <a href={`mailto:${contact}`} className="break-words text-fg underline underline-offset-2">
                    {contact}
                  </a>
                ),
              })}
            </p>
          )}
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
  const [{ item }, session] = await Promise.all([searchParams, getSession()]);
  return <RequestForm kind="report" item={typeof item === "string" ? item : undefined} email={session?.user.email} placeholder={placeholder} done={done} />;
}
