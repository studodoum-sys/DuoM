"use client";

import { useEffect, useRef, useState } from "react";
import type { CardRow } from "@/lib/catalog";
import type { ListParams } from "@/lib/catalog-params";
import { loadServers } from "./actions";
import { useI18n } from "./i18n";
import { ServerCard } from "./server-card";


// A grid of same-height cards, filled left to right; the next page loads when the sentinel nears the viewport.
// skip: names already shown above the list (the skills tab's shelves), left out of every page.
export function ServerList({ params, initial, hasMore: initialMore, skip }: { params: ListParams; initial: CardRow[]; hasMore: boolean; skip?: string[] }) {
  const { t } = useI18n();
  const [rows, setRows] = useState(initial);
  const [hasMore, setHasMore] = useState(initialMore);
  const [error, setError] = useState(false);
  const page = useRef(1);
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || error) return;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting || busy.current) return;
        busy.current = true;
        try {
          const next = await loadServers({ ...params, all: params.all ? "1" : "" }, page.current);
          page.current++;
          setRows((r) => [...r, ...next.rows]);
          setHasMore(next.hasMore);
        } catch {
          setError(true);
        } finally {
          busy.current = false;
        }
      },
      { rootMargin: "800px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [params, hasMore, error, rows.length]);

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {rows.filter((r) => !skip?.includes(r.name)).map((s) => (
          <ServerCard key={s.name} s={s} sort={params.sort} badge={params.type === "all"} />
        ))}
      </div>
      <div ref={sentinel} className="py-8 text-center text-[13px] text-muted" aria-live="polite">
        {error ? (
          <button className="text-fg underline" onClick={() => setError(false)}>
            {t.catalog.loadError}
          </button>
        ) : hasMore ? (
          t.common.loading
        ) : (
          rows.length > 0 && t.catalog.end
        )}
      </div>
    </>
  );
}
