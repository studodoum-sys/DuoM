"use client";

import Link from "next/link";
import { fmt } from "@/lib/i18n/config";
import { BUNDLE_MAX } from "@/lib/bundle";
import { setBundle, useBundle } from "./bundle-store";
import { useI18n } from "./i18n";

// "Add to bundle" on an item page; once added, a link to the bundle page.
export function BundleButton({ name }: { name: string }) {
  const names = useBundle();
  const { t } = useI18n();
  const inIt = names.includes(name);
  const full = !inIt && names.length >= BUNDLE_MAX;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={full}
        onClick={() => setBundle(inIt ? names.filter((n) => n !== name) : [...names, name])}
        className="press h-10 rounded-full border border-line px-4 text-[14px] hover:bg-surface disabled:opacity-50"
      >
        {inIt ? t.bundle.removeFrom : t.bundle.add}
      </button>
      {names.length > 0 && (
        <Link href="/bundle" className="text-[13px] text-muted underline hover:text-fg">
          {fmt(t.bundle.view, { n: names.length })}
        </Link>
      )}
      {full && <span className="text-[13px] text-muted">{fmt(t.bundle.full, { n: BUNDLE_MAX })}</span>}
    </div>
  );
}
