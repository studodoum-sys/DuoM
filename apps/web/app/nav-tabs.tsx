"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { TYPES } from "@/lib/catalog-params";
import { stripLocale } from "@/lib/i18n/config";
import { useBundle } from "./bundle-store";
import { useI18n } from "./i18n";

// Dims the tab the moment it is clicked, before the new list arrives.
function Label({ text }: { text: string }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "opacity-50" : ""}>{text}</span>;
}

// Top navigation: one tab per item type. A search with no type picked shows every type, so no tab is active then.
export function NavTabs() {
  const path = stripLocale(usePathname());
  const sp = useSearchParams();
  const { t } = useI18n();
  const current = path === "/" ? (sp.get("type") ?? (sp.get("q") ? "all" : "mcp")) : path.split("/")[1] === "servers" ? "mcp" : path.split("/")[1];
  const bundle = useBundle().length;
  const tabs: (readonly [string, string, string])[] = [...TYPES.map((x) => [x.id, x.id === "mcp" ? "/" : `/?type=${x.id}`, t.nav.types[x.id]] as const), ["docs", "/docs", t.nav.docs] as const];
  // The bundle tab shows up only once something is in it.
  if (bundle) tabs.push(["bundle", "/bundle", `${t.nav.bundle} ${bundle}`]);
  // The active tab's underline sits on the header's bottom line: the one place, with the install buttons, that uses the accent.
  return (
    <>
      {tabs.map(([id, href, label]) => (
        <Link
          key={id}
          href={href}
          aria-current={current === id ? "page" : undefined}
          className={`relative flex h-full items-center text-[15px] transition-colors after:absolute after:bottom-[-1px] after:left-0 after:h-[2px] after:w-full after:origin-left after:bg-accent after:transition-transform after:duration-200 ${current === id ? "font-medium text-fg after:scale-x-100" : "text-muted after:scale-x-0 hover:text-fg"}`}
        >
          <Label text={label} />
        </Link>
      ))}
    </>
  );
}
