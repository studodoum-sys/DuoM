import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { RiskField } from "@/app/home-demo";
import { homePicks } from "@/lib/catalog";
import { num } from "@/lib/format";
import { HOME } from "@/lib/home-text";
import { fmt } from "@/lib/i18n/config";
import { getLang } from "@/lib/i18n/server";

// Sign-in, sign-up and forgotten password: the form starts at the page's left edge, and on wide screens the other half is
// the catalog itself, one dot for each server.
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="full-bleed -mb-16 -mt-6 grid lg:min-h-[max(660px,calc(100svh-var(--header)))] lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 pb-16 pt-8 sm:py-16 lg:pl-[max(24px,calc((100vw-var(--container-page))/2+24px))]">
        <div className="mx-auto w-full max-w-[400px] space-y-8 lg:mx-0">{children}</div>
      </div>
      <div className="on-dark hidden flex-col bg-bg text-fg lg:flex">
        <Suspense fallback={null}>
          <Picture />
        </Suspense>
      </div>
    </div>
  );
}

async function Picture() {
  await connection();
  // The form must work when the catalog's database does not.
  const [lang, picks] = await Promise.all([getLang(), homePicks().catch(() => null)]);
  if (!picks?.risk.total) return null;
  const { title, text } = HOME[lang].risk;
  return (
    <>
      <div className="relative min-h-0 flex-1">
        <RiskField {...picks.risk} className="absolute inset-0 size-full" />
      </div>
      <div className="max-w-xl space-y-2 p-10 xl:p-12">
        <p className="font-display text-[22px] font-semibold tracking-[-0.03em]">{title}</p>
        <p className="text-pretty text-[14px] leading-relaxed text-muted">{fmt(text, { total: num(picks.risk.total, lang) })}</p>
      </div>
    </>
  );
}
