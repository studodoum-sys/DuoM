import Link from "next/link";
import type { Dict } from "@/lib/i18n";

// DuoM > the type's list > this item, so a detail page always has a way back to its list.
export function Crumbs({ type, title, t }: { type: string; title: string; t: Dict }) {
  return (
    <nav aria-label={t.item.crumbs} className="flex min-w-0 items-center gap-2 text-[13px] text-muted">
      <Link href="/" className="hover:text-fg">
        DuoM
      </Link>
      <span aria-hidden>›</span>
      <Link href={type === "mcp" ? "/" : `/?type=${type}`} className="hover:text-fg">
        {t.nav.types[type as keyof typeof t.nav.types] ?? type}
      </Link>
      <span aria-hidden>›</span>
      <span aria-current="page" className="truncate text-fg">
        {title}
      </span>
    </nav>
  );
}
