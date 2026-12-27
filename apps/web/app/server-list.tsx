"use client";

import { useRef, useState } from "react";
import type { CardRow } from "@/lib/catalog";
import type { ListParams } from "@/lib/catalog-params";
import { loadServers } from "./actions";
import { useI18n } from "./i18n";
import { ServerCard, ServerRow } from "./server-card";

// MCP servers are cards, everything else is one row per item. More come when asked for: a list that goes on by itself never
// lets anybody reach what is under it.
// skip: names already shown above the list (the skills tab's shelves), left out of every page.
export function ServerList({ params, initial, hasMore: initialMore, skip }: { params: ListParams; initial: CardRow[]; hasMore: boolean; skip?: string[] }) {
  const { t } = useI18n();
  const [rows, setRows] = useState(initial);
  const [hasMore, setHasMore] = useState(initialMore);
  const [error, setError] = useState(false);
  const page = useRef(1);
  const [busy, setBusy] = useState(false);

  async function more() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      const next = await loadServers({ ...params, all: params.all ? "1" : "" }, page.current);
      page.current++;
      setRows((r) => [...r, ...next.rows]);
      setHasMore(next.hasMore);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const shown = rows.filter((r) => !skip?.includes(r.name));
  return (
    <>
      {params.type === "mcp" ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s) => (
            <li key={s.name} className="grid min-w-0">
              <ServerCard s={s} sort={params.sort} />
            </li>
          ))}
        </ul>
      ) : (
        <ul>
          {shown.map((s) => (
            <ServerRow key={s.name} s={s} sort={params.sort} badge={params.type === "all"} />
          ))}
        </ul>
      )}
      <div className="py-8 text-center text-[14px] text-muted" aria-live="polite">
        {hasMore ? (
          <button type="button" onClick={() => void more()} aria-busy={busy} className="press btn btn-lg btn-soft">
            {busy ? t.common.loading : error ? t.catalog.loadError : t.catalog.showMore}
          </button>
        ) : (
          rows.length > 0 && t.catalog.end
        )}
      </div>
    </>
  );
}
