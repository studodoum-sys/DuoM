"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

// Shown while the catalog loads: the same shapes as the page, so it reads as "loading" and not as an empty page.
const bar = "rounded-full bg-surface";

export function CatalogSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="animate-pulse space-y-6 motion-reduce:animate-none">
      {/* The URL is only known in the browser; the prerendered shell assumes the home page, the most common. */}
      <Suspense fallback={<Top home />}>
        <TopFromUrl />
      </Suspense>
      <div className={`${bar} h-9 w-64`} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-[188px] rounded-card border border-line" />
        ))}
      </div>
    </div>
  );
}

function TopFromUrl() {
  return <Top home={useSearchParams().toString() === ""} />;
}

function Top({ home }: { home: boolean }) {
  if (!home) return <div className={`${bar} h-12`} />;
  return (
    <div className="mx-auto max-w-3xl space-y-4 pt-4 sm:pt-8">
      <div className={`${bar} mx-auto h-9 w-4/5 sm:h-12`} />
      <div className={`${bar} mx-auto h-4 w-3/5`} />
      <div className={`${bar} mx-auto !mt-8 h-14`} />
    </div>
  );
}
