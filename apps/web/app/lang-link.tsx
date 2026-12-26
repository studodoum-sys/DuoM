"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { linkPath } from "@/lib/i18n/config";
import { useI18n } from "./i18n";

// next/link for pages search engines read: on a Korean page it goes to the next page's Korean address (linkPath).
export default function LangLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={linkPath(href, useI18n().lang)} {...rest} />;
}
