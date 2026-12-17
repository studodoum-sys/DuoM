import Link from "next/link";
import { Icon } from "@/app/material-icon";
import { ERROR_TEXT } from "@/lib/error-text";
import { HOME } from "@/lib/home-text";
import { localePath } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";

// No such page: the header and footer stay, and a search offers the way on.
export default async function NotFound() {
  const [lang, t] = await Promise.all([getLang(), getT()]);
  const link = "underline decoration-line underline-offset-4 hover:decoration-fg";
  return (
    <div className="mx-auto max-w-[560px] py-20 sm:py-28">
      <title>{`${t.missing.title} · DuoM`}</title>
      <h1 className="text-balance text-[28px] font-semibold tracking-[-0.02em] sm:text-[34px]">{t.missing.title}</h1>
      <p className="mt-3 text-pretty text-[16px] leading-relaxed text-muted">{t.missing.body}</p>
      <form action={localePath("/", lang)} role="search" className="mt-8 flex h-14 items-center gap-3 rounded-card border border-line bg-bg pl-5 pr-1.5 transition-colors focus-within:border-fg/50">
        <Icon name="search" size={20} className="shrink-0 text-muted" />
        <input type="search" name="q" required placeholder={HOME[lang].placeholder} aria-label={t.catalog.searchAria} className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-muted" />
        <button className="press btn btn-lg btn-main">{HOME[lang].search}</button>
      </form>
      <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
        <Link href="/" className={link}>{ERROR_TEXT[lang].home}</Link>
        <Link href="/?type=mcp" className={link}>{t.missing.list}</Link>
      </p>
    </div>
  );
}
