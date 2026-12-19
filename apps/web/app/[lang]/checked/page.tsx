import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ServerIcon } from "@/app/server-card";
import { isBot } from "@/lib/bot";
import { CHECKED_MAX, checkedServers, itemPath } from "@/lib/catalog";
import { num } from "@/lib/format";
import { fmt, langAlternates } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { inLang } from "@/lib/translate-page";

export async function generateMetadata() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  return { title: t.checked.title, description: t.checked.description, alternates: langAlternates("/checked", lang) };
}

export default async function CheckedPage() {
  const t = await getT();
  const c = t.checked;
  return (
    <div className="mx-auto max-w-[860px] pb-10 pt-6 sm:pt-10">
      <h1 className="text-balance text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">{c.h1}</h1>
      <p className="mt-4 text-pretty text-[17px] leading-relaxed text-muted">{fmt(c.lead, { max: CHECKED_MAX })}</p>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-[15px] leading-7 text-muted">
        {c.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="mt-4 text-[15px] text-muted">
        {c.note}{" "}
        <a href="/checked.md" className="text-fg underline underline-offset-2">
          {c.markdown}
        </a>
      </p>
      <Suspense fallback={<p className="mt-10 min-h-[60vh] text-muted">{t.common.loading}</p>}>
        <Lists />
      </Suspense>
    </div>
  );
}

async function Lists() {
  await connection(); // DB rows hold Date objects: render at request time
  const [groups, t, lang, bot] = await Promise.all([checkedServers(), getT(), getLang(), isBot()]);
  const translated = await inLang(groups.flatMap((g) => g.servers), lang, !bot);
  const byName = new Map(translated.map((s) => [s.name, s]));
  return groups.map((g) => (
    <section key={g.category} className="mt-14">
      <h2 className="flex items-baseline justify-between gap-4 text-[20px] font-semibold tracking-[-0.01em]">
        <Link href={`/?type=mcp&cat=${g.category}`} className="hover:underline">
          {t.categories[g.category]}
        </Link>
        <span className="text-[13px] font-normal text-muted">{fmt(t.checked.count, { n: num(g.servers.length, lang) })}</span>
      </h2>
      <ol className="mt-3 divide-y divide-line">
        {g.servers.map((raw) => {
          const s = byName.get(raw.name) ?? raw;
          return (
            <li key={s.name} className="relative flex gap-4 py-4">
              <ServerIcon icon={s.icon} name={s.name} title={s.title} size={36} />
              <div className="min-w-0 flex-1">
                <h3 className="text-[16px] font-semibold leading-snug">
                  <Link href={itemPath(s.name, "mcp")} className="after:absolute after:inset-0 hover:underline">
                    {s.title}
                  </Link>
                </h3>
                <p className="truncate text-[13px] text-muted">
                  {s.ownerName} <span className="font-mono text-[12px]">{raw.version}</span>
                </p>
                <p className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-muted">{s.description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  ));
}
