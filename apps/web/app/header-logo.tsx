import Link from "@/app/lang-link";

// Chrome fetches ten unimportant files at a time and the page's scripts are among them: the two marks (7 KB) must not take
// two of those places, so they are marked as important.
// The DuoM mark in the site header. From md up a thin rule after the mark separates the brand from the tabs.
export function LogoLink({ label, beta }: { label: string; beta: string }) {
  return (
    <span className="mr-auto flex items-center gap-3 md:mr-0 lg:gap-7">
      <span className="flex items-center gap-2.5">
        <Link href="/" aria-label={label} className="press flex h-14 shrink-0 items-center md:h-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img fetchPriority="high" src="/duom-symbol-white.png" alt="" width={106} height={120} className="logo-dark h-6 w-auto md:h-[26px]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img fetchPriority="high" src="/duom-symbol-black.png" alt="" width={106} height={120} className="logo-light hidden h-6 w-auto md:h-[26px]" />
        </Link>
        <span className="whitespace-nowrap text-[13px] text-muted">{beta}</span>
      </span>
      <span aria-hidden className="hidden h-5 w-px bg-fg/20 md:block" />
    </span>
  );
}
