"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The DuoM mark in the site header. Hidden on the sign-in pages, which show the logo large beside the form.
export function HeaderLogo({ label }: { label: string }) {
  const path = usePathname();
  if (/^(\/(ko|ja|zh))?\/(sign-in|sign-up|forgot-password)(\/|$)/.test(path)) return <span className="mr-auto h-14 sm:hidden" />;
  return <LogoLink label={label} />;
}

// From sm up a thin rule after the mark separates the brand from the tabs.
export function LogoLink({ label }: { label: string }) {
  return (
    <span className="mr-auto flex items-center gap-7 sm:mr-0">
      <Link href="/" aria-label={label} className="press flex h-14 items-center sm:h-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-symbol-white.png" alt="" width={106} height={120} className="logo-dark h-6 w-auto sm:h-[26px]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/duom-symbol-black.png" alt="" width={106} height={120} className="logo-light hidden h-6 w-auto sm:h-[26px]" />
      </Link>
      <span aria-hidden className="hidden h-5 w-px bg-fg/20 sm:block" />
    </span>
  );
}
