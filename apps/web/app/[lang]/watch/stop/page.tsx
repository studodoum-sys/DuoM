import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccountsDb } from "@/db/client";
import { user, watches } from "@/db/schema";
import { localePath } from "@/lib/i18n/config";
import { actionLang, getT } from "@/lib/i18n/server";
import { readStopToken, type StopKind } from "@/lib/watch-link";

export async function generateMetadata() {
  return { title: (await getT()).watch.mail.stop, robots: { index: false } };
}

const kindOf = (v: unknown): StopKind => (v === "maker" ? "maker" : "watch");

// The "stop these emails" link of a watch or maker email. Opening it changes nothing (mail scanners open links); the button does.
async function stopAll(form: FormData) {
  "use server";
  const token = form.get("t");
  const kind = kindOf(form.get("for"));
  const id = typeof token === "string" ? readStopToken(token, kind) : null;
  if (!id) return;
  const db = await getAccountsDb();
  if (kind === "maker") await db.update(user).set({ fixMailOff: true }).where(eq(user.id, id));
  else await db.delete(watches).where(eq(watches.userId, id));
  redirect(`${localePath("/watch/stop", await actionLang())}?done=1&for=${kind}`);
}

async function Body({ searchParams }: Pick<PageProps<"/[lang]/watch/stop">, "searchParams">) {
  const [{ t: token, done, for: f }, t] = await Promise.all([searchParams, getT()]);
  const kind = kindOf(f);
  const m = t.watch.mail;
  if (done) return <p className="text-[15px] leading-7">{kind === "maker" ? m.makerStopped : m.stopped}</p>;
  if (typeof token !== "string" || !readStopToken(token, kind)) return <p className="text-[15px] leading-7 text-muted">{kind === "maker" ? m.makerStopBad : m.stopBad}</p>;
  return (
    <form action={stopAll} className="space-y-6">
      <p className="text-[15px] leading-7 text-muted">{kind === "maker" ? m.makerStopLead : m.stopLead}</p>
      <input type="hidden" name="t" value={token} />
      <input type="hidden" name="for" value={kind} />
      <button className="press btn btn-lg btn-main">{kind === "maker" ? m.stop : m.stopButton}</button>
    </form>
  );
}

export default async function StopPage({ searchParams }: PageProps<"/[lang]/watch/stop">) {
  const t = await getT();
  return (
    <div className="mx-auto max-w-[520px] space-y-6 pb-16 pt-6 sm:pt-12">
      <h1 className="text-2xl font-semibold">{t.watch.mail.stop}</h1>
      <Suspense fallback={<div className="h-32" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
