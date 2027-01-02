"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { inputCls } from "@/app/field";
import { Icon } from "@/app/material-icon";
import { ServerIcon } from "@/app/server-card";
import { readable } from "@/lib/check-config";
import { catalogQuery, matchesName } from "@/lib/check-search";

// Picking servers by name, on /check and in My servers: a search field, and tiles to press.
const Pick = z.object({ name: z.string(), title: z.string(), icon: z.string().nullable() });
const Hits = z.object({ servers: z.array(Pick.extend({ ownerName: z.string().nullable(), kinds: z.array(z.string()), listed: z.boolean() })) });
export type Pick = z.infer<typeof Pick>;
export type Hit = z.infer<typeof Hits>["servers"][number];

export const tiles = "grid grid-cols-2 gap-2 sm:grid-cols-3";

export function Tile({ p, on, toggle }: { p: Pick; on: boolean; toggle: (p: Pick) => void }) {
  return (
    <li className="max-sm:last:odd:hidden">
      <button type="button" aria-pressed={on} onClick={() => toggle(p)} className="press flex h-14 w-full items-center gap-2.5 rounded-card bg-surface px-2.5 text-left hover:bg-line aria-pressed:bg-line">
        <ServerIcon icon={p.icon} name={p.name} title={p.title} size={32} />
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{p.title.replace(/^MCP (for )?| MCP( Server)?$/g, "")}</span>
        {on && <Icon name="check" size={18} className="pop shrink-0" />}
      </button>
    </li>
  );
}

// A name to look for. onCommand: an install command or a config was pasted or typed here instead. unfit: why this one cannot be picked.
export function Search({ label, placeholder, onPick, onCommand, unfit }: { label: string; placeholder: string; onPick: (p: Pick) => void; onCommand?: (text: string) => void; unfit?: (h: Hit) => string | false }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ word: string; servers: Hit[] } | null>(null);
  const word = catalogQuery(q);
  const hits = results?.word === word ? results.servers.filter((h) => matchesName(q, h)).slice(0, 6).map((h) => ({ ...h, no: unfit?.(h) })) : [];
  useEffect(() => {
    if (!word) return;
    const ctl = new AbortController();
    const id = setTimeout(async () => {
      const r = await fetch(`/api/v1/servers?q=${encodeURIComponent(word)}`, { signal: ctl.signal }).catch(() => null);
      const p = Hits.safeParse(r?.ok ? await r.json().catch(() => null) : null);
      if (p.success && !ctl.signal.aborted) setResults({ word, servers: p.data.servers });
    }, 200);
    return () => {
      clearTimeout(id);
      ctl.abort();
    };
  }, [word]);
  const pick = (h: Hit) => {
    onPick(h);
    setQ("");
    setResults(null);
  };
  return (
    <div className="relative">
      <Icon name="search" size={20} className="pointer-events-none absolute left-4 top-3.5 text-muted" />
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          if (catalogQuery(e.target.value) !== word) setResults(null);
        }}
        onPaste={(e) => {
          const text = e.clipboardData.getData("text");
          if (!onCommand || !readable(text)) return;
          e.preventDefault();
          onCommand(text);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setResults(null);
          if (e.key !== "Enter") return;
          if (onCommand && readable(q)) return onCommand(q);
          const first = hits.find((h) => !h.no);
          if (!first) return;
          e.preventDefault();
          pick(first);
        }}
        autoComplete="off"
        role="combobox"
        aria-label={label}
        aria-expanded={hits.length > 0}
        aria-controls="pick-list"
        placeholder={placeholder}
        className={`${inputCls} h-12 pl-12`}
      />
      {hits.length > 0 && (
        <ul id="pick-list" role="listbox" className="pop absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-card border border-line bg-surface p-1 shadow-lg">
          {hits.map((h) => (
            <li key={h.name} role="option" aria-selected={false} aria-disabled={!!h.no}>
              <button type="button" disabled={!!h.no} onClick={() => pick(h)} className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left hover:bg-line disabled:bg-transparent">
                <ServerIcon icon={h.icon} name={h.name} title={h.title} size={32} />
                <span className="min-w-0">
                  <span className={`block truncate text-[14px] font-medium ${h.no ? "text-muted" : ""}`}>{h.title}</span>
                  <span className="block truncate text-[12px] text-muted">{h.no || (h.ownerName ?? h.name)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
