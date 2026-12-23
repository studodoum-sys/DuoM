import type { ReactNode } from "react";

// Pages that list or explain something: what the page is stays at the page's left edge (and in view on wide screens),
// the content is on the right. The docs, terms and maker pages use the same two columns with a table of contents.
export function Split({ side, children }: { side: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-10 pb-10 pt-2 sm:pt-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-20">
      <div className="lg:sticky lg:top-[97px] lg:self-start">{side}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
