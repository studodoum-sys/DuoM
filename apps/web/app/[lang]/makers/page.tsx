import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { RequestForm } from "@/app/request-form";

export async function generateMetadata() {
  return { title: (await getT()).meta.makers };
}

export default async function MakersPage() {
  const t = await getT();
  return (
    <div className="mx-auto max-w-[640px] space-y-8 pt-8">
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">{t.makers.h1}</h1>
        <p className="text-muted">{t.makers.body}</p>
      </div>
      <List title={t.makers.nowTitle} items={t.makers.now} />
      <List title={t.makers.soonTitle} items={t.makers.soon} />
      <div className="space-y-4 border-t border-line pt-8">
        <p className="text-muted">{t.makers.join}</p>
        <Suspense fallback={<div className="h-80" />}>
          <Form placeholder={t.makers.placeholder} done={t.makers.done} />
        </Suspense>
      </div>
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="space-y-2">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      <ul className="list-disc space-y-1.5 pl-5 text-muted marker:text-line">
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </section>
  );
}

// Signed in: the email is filled in.
async function Form({ placeholder, done }: { placeholder: string; done: string }) {
  const session = await getSession();
  return <RequestForm kind="waitlist" email={session?.user.email} placeholder={placeholder} done={done} />;
}
