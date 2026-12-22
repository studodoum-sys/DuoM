"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { isLanding } from "@/lib/catalog-params";

// Shown while the catalog loads: the same shapes as the page, so it reads as "loading" and not as an empty page.
const bar = "rounded-full bg-surface";

export function CatalogSkeleton({ label }: { label: string }) {
  // The URL is only known in the browser; the prerendered shell assumes the home page, the most common: plain space.
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <ListFromUrl label={label} />
    </Suspense>
  );
}

function ListFromUrl({ label }: { label: string }) {
  if (isLanding(useSearchParams().keys())) return <div className="min-h-screen" />;
  return (
    <div role="status" aria-label={label} className="animate-pulse space-y-6 motion-reduce:animate-none">
      <div className="h-[72px] w-full max-w-md rounded-card bg-surface" />
      <div className={`${bar} h-9`} />
      <div>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-5 border-t border-line py-4 first:border-t-0">
            <div className="size-11 rounded-[10px] bg-surface" />
            <div className={`${bar} h-4 w-40`} />
            <div className={`${bar} h-4 flex-1 max-md:hidden`} />
          </div>
        ))}
      </div>
    </div>
  );
}
