"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The wordmark in the site header. Hidden on the sign-in pages, which show it large beside the form.
export function HeaderLogo({ label }: { label: string }) {
  const path = usePathname();
  if (/^(\/(ko|ja|zh))?\/(sign-in|sign-up|forgot-password)(\/|$)/.test(path)) return <span className="mr-auto h-14 sm:h-auto" />;
  return <LogoLink label={label} />;
}

// Without the path check: the fallback while the path is not known yet (prerendered pages).
export function LogoLink({ label }: { label: string }) {
  return (
    <Link href="/" aria-label={label} className="mr-auto flex h-14 items-center sm:h-auto">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/duom-wordmark-dark.png" alt="DuoM" width={480} height={115} className="logo-dark h-6 w-auto" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/duom-wordmark-light.png" alt="DuoM" width={480} height={115} className="logo-light hidden h-6 w-auto" />
    </Link>
  );
}
