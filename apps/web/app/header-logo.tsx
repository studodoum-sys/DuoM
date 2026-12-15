"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The DuoM mark in the site header. Hidden on the sign-in pages, which show the logo large beside the form.
export function HeaderLogo({ label }: { label: string }) {
  const path = usePathname();
  if (/^(\/(ko|ja|zh))?\/(sign-in|sign-up|forgot-password)(\/|$)/.test(path)) return <span className="mr-auto h-14 md:hidden" />;
  return <LogoLink label={label} />;
}

// From md up a thin rule after the mark separates the brand from the tabs.
export function LogoLink({ label }: { label: string }) {
  return (
    <span className="mr-auto flex items-center gap-4 md:mr-0 lg:gap-7">
      <Link href="/" aria-label={label} className="press flex h-14 items-center md:h-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-symbol-white.png" alt="" width={106} height={120} className="logo-dark h-6 w-auto md:h-[26px]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-symbol-black.png" alt="" width={106} height={120} className="logo-light hidden h-6 w-auto md:h-[26px]" />
      </Link>
      <span aria-hidden className="hidden h-5 w-px bg-fg/20 md:block" />
    </span>
  );
}
