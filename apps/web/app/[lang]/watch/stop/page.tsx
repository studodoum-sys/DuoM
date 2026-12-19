import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccountsDb } from "@/db/client";
import { watches } from "@/db/schema";
import { localePath } from "@/lib/i18n/config";
import { actionLang, getT } from "@/lib/i18n/server";
import { readStopToken } from "@/lib/watch-link";

export async function generateMetadata() {
  return { title: (await getT()).watch.mail.stopTitle, robots: { index: false } };
}

// The "stop these emails" link of a watch email. Opening it changes nothing (mail scanners open links); the button does.
async function stopAll(form: FormData) {
  "use server";
  const token = form.get("t");
  const id = typeof token === "string" ? readStopToken(token) : null;
  if (!id) return;
  await (await getAccountsDb()).delete(watches).where(eq(watches.userId, id));
  redirect(`${localePath("/watch/stop", await actionLang())}?done=1`);
}

async function Body({ searchParams }: Pick<PageProps<"/[lang]/watch/stop">, "searchParams">) {
  const [{ t: token, done }, t] = await Promise.all([searchParams, getT()]);
  const m = t.watch.mail;
  if (done) return <p className="text-[15px] leading-7">{m.stopped}</p>;
  if (typeof token !== "string" || !readStopToken(token)) return <p className="text-[15px] leading-7 text-muted">{m.stopBad}</p>;
  return (
    <form action={stopAll} className="space-y-6">
      <p className="text-[15px] leading-7 text-muted">{m.stopLead}</p>
      <input type="hidden" name="t" value={token} />
      <button className="press btn btn-lg btn-main">{m.stopButton}</button>
    </form>
  );
}

export default async function StopPage({ searchParams }: PageProps<"/[lang]/watch/stop">) {
  const t = await getT();
  return (
    <div className="mx-auto max-w-[520px] space-y-6 pb-16 pt-6 sm:pt-12">
      <h1 className="text-2xl font-semibold">{t.watch.mail.stopTitle}</h1>
      <Suspense fallback={<div className="h-32" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
