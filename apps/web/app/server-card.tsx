"use client";

import { byline } from "@/lib/byline";

import Link from "next/link";
import { useState } from "react";
import type { CardRow } from "@/lib/catalog";
import { itemHref, runLabel } from "@/lib/catalog-params";
import { ago, compact, num } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n";
import { domainVerified, popularityParts } from "@/lib/popularity-score";
import { BundleButton } from "./bundle-button";
import { useI18n } from "./i18n";

// Muted tile colors for servers without an image, picked by name so each one keeps its color.
const TILES = ["#3b4a63", "#4a3b63", "#633b4f", "#63503b", "#3b6352", "#3b5c63", "#5a633b", "#4f4f57"];

// Stored icon (served by DUOM itself), else a tile with initials.
export function ServerIcon({ icon, name, title, size = 40 }: { icon: string | null; name: string; title: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  const box = { width: size, height: size };
  if (icon && !broken)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={icon} alt="" style={box} loading="lazy" onError={() => setBroken(true)} className="shrink-0 rounded-[10px] bg-white object-contain" />
    );
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const words = title.replace(/\b(MCP|Server)\b/gi, "").trim().split(/[\s_-]+/).filter(Boolean);
  const initials = ((words[0]?.[0] ?? title[0] ?? "?") + (words[1]?.[0] ?? "")).toUpperCase();
  return (
    <div
      style={{ ...box, background: TILES[h % TILES.length], fontSize: size * 0.36 }}
      className="flex shrink-0 items-center justify-center rounded-[10px] font-semibold text-white/90"
      aria-hidden
    >
      {initials}
    </div>
  );
}

// No code was read: a remote-only server runs on its maker's machines; codeRead false is a Docker image, a binary or a failed download.
const remoteOnly = (kinds: string[] | null | undefined) => !!kinds?.length && kinds.every((k) => k === "remote");

// Never reads as a safety stamp: no signals is grey text with what was (and wasn't) checked in its tooltip.
// Signals keep the severity tokens, shape as well as color (⬣ high, ▲ medium, ● low).
export function SignalBadge({ count, level, type = "mcp", kinds, codeRead }: { count: number; level: string | null; type?: string; kinds?: string[] | null; codeRead?: boolean | null }) {
  const { t } = useI18n();
  if (!count)
    return (
      <span className="text-muted" title={type === "skill" ? t.card.noSignalsSkillTip : t.card.noSignalsTip}>
        {t.card.noSignals}
        {type === "mcp" && (remoteOnly(kinds) || codeRead === false) && <span title={t.card.codeUnknownTip}> · {t.card.codeUnknown}</span>}
        {/* null: the code job has not reached it yet (undefined: a caller that doesn't know, such as the list card) */}
        {type === "mcp" && codeRead === null && !remoteOnly(kinds) && <span title={t.card.codePendingTip}> · {t.card.codePending}</span>}
      </span>
    );
  const [color, shape, word] =
    level === "high" ? ["text-sev-high", "⬣", t.card.high] : level === "medium" ? ["text-sev-medium", "▲", t.card.caution] : ["text-sev-low", "●", t.card.info];
  return (
    <span className={`font-medium ${color}`} title={fmt(t.card.riskTip, { n: count, level: t.signals.severity[level ?? "info"] ?? level ?? "" })}>
      {shape} {word} {count}
    </span>
  );
}

// The number at the card's top right is the sort key itself, so it reads in order down the list:
// popular → the 0-100 score (parts in the tooltip), updated → last update, new → when DUOM first listed it.
// Stacks and rules are DUOM's own: no outside numbers.
function metric(s: CardRow, sort: string, t: Dict, lang: string): { text: string; title?: string } {
  if (sort === "updated") return { text: ago(s.updatedAt, lang) };
  if (sort === "new") return { text: fmt(t.card.newShort, { ago: ago(s.firstSeenAt, lang) }) };
  // Skills: their own install count (skills.sh). Repo stars are shared by every skill of a repo, so they never rank here.
  if (s.type === "skill") return s.installs != null ? { text: fmt(t.card.installsShort, { n: compact(s.installs, lang) }), title: t.card.installsTip } : { text: "" };
  if (s.type !== "mcp") return { text: "" };
  const p = popularityParts({
    stars: s.stars,
    downloads: s.scoredDownloads ?? s.weeklyDownloads,
    updatedAt: s.updatedAt,
    domainVerified: s.type === "mcp" && domainVerified(s.name),
  });
  return { text: fmt(t.card.popShort, { n: Math.round(s.popularity) }), title: fmt(t.card.scoreParts, { score: s.popularity, s: p.stars, d: p.downloads, f: p.fresh, v: p.domain }) };
}

const GITHUB = "M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.81.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.87.51-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z";

// Who made it, and how the registry knows: a GitHub account, or a DNS/HTTP-verified domain.
function Maker({ s, t }: { s: CardRow; t: Dict }) {
  if (s.type !== "mcp") return <span className="truncate">{byline(t, s)}</span>;
  const gh = s.name.startsWith("io.github.");
  return (
    <span className="flex min-w-0 items-center gap-1" title={gh ? t.card.githubTip : domainVerified(s.name) ? t.card.domainTip : undefined}>
      <span className="truncate">{fmt(t.card.by, { owner: s.ownerName })}</span>
      {gh ? (
        <svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" className="shrink-0" aria-hidden>
          <path d={GITHUB} />
        </svg>
      ) : (
        domainVerified(s.name) && (
          <svg viewBox="0 0 16 16" width="12" height="12" className="shrink-0 text-fg" aria-hidden>
            <path d="M8 1.2 9.6 2.5l2-.2.7 1.9 1.8 1-.4 2 1 1.8-1.5 1.4-.1 2-2 .4-1.3 1.6L8 13.8l-1.8.6-1.3-1.6-2-.4-.1-2L1.3 9 2.3 7.2l-.4-2 1.8-1 .7-1.9 2 .2Z" fill="currentColor" opacity=".9" />
            <path d="m5.3 8.1 1.8 1.8 3.6-3.6" fill="none" stroke="var(--color-bg)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      )}
    </span>
  );
}

// Card: icon + name + maker (and the sort number) on top, two lines of description, then a meta line
// (risk signals only when there are some · how it runs · stars and downloads).
// The whole card is a link (stretched from the title); installing happens on the item's page.
export function ServerCard({ s, sort, badge }: { s: CardRow; sort: string; badge: boolean }) {
  const { t, lang } = useI18n();
  const m = metric(s, sort, t, lang);
  const run = s.type === "mcp" ? s.kinds?.map(runLabel)[0] : null;
  const tag = run ? (run === "Remote" ? t.catalog.remote : run) : s.category && s.category !== "other" ? t.categories[s.category] : null;
  const meta = [
    s.signalCount > 0 && (
      <span key="r" data-tour="risk">
        <SignalBadge count={s.signalCount} level={s.signalLevel} />
      </span>
    ),
    tag && <span key="t">{tag}</span>,
    s.stars != null && s.type !== "skill" && <span key="s">{fmt(t.card.starsShort, { n: compact(s.stars, lang) })}</span>,
    !!s.weeklyDownloads && (
      <span key="d" title={fmt(t.card.downloadsTitle, { n: num(s.weeklyDownloads, lang) })}>
        {fmt(t.card.downloadsShort, { n: compact(s.weeklyDownloads, lang) })}
      </span>
    ),
    s.duomInstalls > 0 && <span key="i">{fmt(t.card.duomInstallsShort, { n: compact(s.duomInstalls, lang) })}</span>,
  ].filter(Boolean);
  return (
    <div data-tour="card" className="fade-in group relative flex min-w-0 flex-col rounded-card border border-line bg-surface p-4 transition-colors duration-150 hover:border-muted/50">
      <div className="flex min-w-0 items-center gap-3">
        <ServerIcon icon={s.icon} name={s.name} title={s.title} size={40} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link href={itemHref(s.name, s.type)} className="truncate text-[15px] font-semibold tracking-[-0.01em] after:absolute after:inset-0 after:rounded-card">
              {s.title}
            </Link>
            {badge && <span className="shrink-0 rounded-[5px] bg-line px-1.5 text-[10px] font-semibold leading-[16px] text-muted">{t.card.types[s.type] ?? s.type}</span>}
          </div>
          <div className="mt-0.5 flex min-w-0 items-center text-[12px] text-muted">
            <Maker s={s} t={t} />
            {s.featured && s.type !== "stack" && (
              <span title={t.card.officialTip} className="ml-1.5 flex shrink-0 items-center gap-0.5 font-medium text-fg/85">
                <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
                  <path d="M8 1.2 9.6 2.5l2-.2.7 1.9 1.8 1-.4 2 1 1.8-1.5 1.4-.1 2-2 .4-1.3 1.6L8 13.8l-1.8.6-1.3-1.6-2-.4-.1-2L1.3 9 2.3 7.2l-.4-2 1.8-1 .7-1.9 2 .2Z" fill="currentColor" />
                  <path d="m5.3 8.1 1.8 1.8 3.6-3.6" fill="none" stroke="var(--color-bg)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t.card.official}
              </span>
            )}
          </div>
        </div>
        {m.text && (
          <span className="relative shrink-0 self-start text-[12px] font-semibold tabular-nums text-fg/85" title={m.title} suppressHydrationWarning>
            {m.text}
          </span>
        )}
        {s.type === "skill" && (
          // Above the stretched title link, so it downloads instead of opening the page.
          <a
            href={`/api/download/${s.name.split("/").map(encodeURIComponent).join("/")}`}
            download
            title={t.card.download}
            aria-label={`${t.card.download}: ${s.title}`}
            className="relative z-10 -m-1 shrink-0 self-start rounded-md p-1 text-muted hover:bg-line hover:text-fg"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" />
            </svg>
          </a>
        )}
      </div>
      <p className="mt-3 line-clamp-2 min-h-[2lh] text-[13px] leading-[1.5] text-muted">{s.description}</p>
      <div className="mt-3 flex min-w-0 items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden whitespace-nowrap text-[12px] text-muted">
          {meta.map((x, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <span className="text-line">·</span>}
              {x}
            </span>
          ))}
        </div>
        <BundleButton small item={{ name: s.name, title: s.title, type: s.type, level: s.signalLevel }} />
      </div>
    </div>
  );
}
