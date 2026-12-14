"use client";

import { byline } from "@/lib/byline";

import Link from "next/link";
import { useState } from "react";
import type { CardRow } from "@/lib/catalog";
import { itemHref } from "@/lib/catalog-params";
import { ago, compact, num } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n";
import { domainVerified, popularityParts } from "@/lib/popularity-score";
import { BundleButton } from "./bundle-button";
import { useI18n } from "./i18n";
import { Icon } from "@/app/material-icon";

// GitHub's stock grey picture, stored for many makers by mistake (lib/icons.ts GITHUB_STOCK_AVATAR): shown as no icon.
const STOCK = "/icons/2ae73e12cb1e9989929920c4e9da0b02b6f6f8f0bd1944ac9ebfbf6b4dca746b";

// Hues for the initials tile, picked by name so each item keeps its own; the tile's lightness lives in globals.css (.tile).
const HUES = [25, 55, 85, 150, 190, 230, 265, 310, 350];

// Stored icon (served by DUOM itself), else a soft tinted tile with initials.
export function ServerIcon({ icon, name, title, size = 40 }: { icon: string | null; name: string; title: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  const box = { width: size, height: size };
  if (icon && !broken && !icon.startsWith(STOCK))
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={icon} alt="" style={box} loading="lazy" onError={() => setBroken(true)} className="shrink-0 rounded-[10px] border border-line bg-white object-contain" />
    );
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  // Letters and digits only: "EdgarTools (Python library)" is E P, not E(.
  const words = title.replace(/\b(MCP|Server)\b/gi, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const initials = ((words[0]?.[0] ?? "?") + (words[1]?.[0] ?? "")).toUpperCase();
  return (
    <div
      style={{ ...box, fontSize: size * 0.34, "--tile-h": HUES[h % HUES.length] } as React.CSSProperties}
      className="tile font-display flex shrink-0 items-center justify-center rounded-[10px] font-semibold tracking-[-0.02em]"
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
  const official = s.featured && s.type !== "stack";
  if (s.type !== "mcp") return <span className="truncate">{byline(t, s)}</span>;
  const gh = s.name.startsWith("io.github.");
  return (
    <span className="flex min-w-0 items-center gap-1" title={gh ? t.card.githubTip : domainVerified(s.name) ? t.card.domainTip : undefined}>
      <span className="truncate">{fmt(t.card.by, { owner: s.ownerName })}</span>
      {official ? null : gh ? (
        <svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" className="shrink-0" aria-hidden>
          <path d={GITHUB} />
        </svg>
      ) : (
        domainVerified(s.name) && (
          <Icon name="language" size={13} />
        )
      )}
    </span>
  );
}

// A GitHub account picture is a logo for companies but often a face for one person; on MCP cards only official makers keep it
// (skills come from a curated list of repos, mostly companies), so the grid reads as one set: real logos or the same quiet tile.
const cardIcon = (s: CardRow) => s.type === "mcp" && (s.iconSource === "account" || s.iconSource === "github") && !s.featured ? null : s.icon;

// Card: icon + name + maker on top, two lines of description, then one quiet line: risk signals first when there are
// some (the point of DuoM; "no signals" on nearly every card read as boilerplate), then stars and weekly downloads. The sort number shows only for the time sorts, where it is the order itself.
// The whole card is a link (stretched from the title); installing happens on the item's page.
export function ServerCard({ s, sort, badge }: { s: CardRow; sort: string; badge: boolean }) {
  const { t, lang } = useI18n();
  const m = sort === "popular" ? { text: "" } : metric(s, sort, t, lang);
  const meta = [
    s.type === "mcp" && s.signalCount > 0 && (
      <span key="r" data-tour="risk">
        <SignalBadge count={s.signalCount} level={s.signalLevel} />
      </span>
    ),
    s.type === "skill" && s.installs != null && <span key="n" title={t.card.installsTip}>{fmt(t.card.installsShort, { n: compact(s.installs, lang) })}</span>,
    s.type === "skill" && s.category && s.category !== "other" && <span key="c">{t.categories[s.category]}</span>,
    s.stars != null && s.type !== "skill" && (
      <span key="s" className="inline-flex items-center gap-0.5">
        <Icon name="star" size={13} />
        {fmt(t.card.starsShort, { n: compact(s.stars, lang) })}
      </span>
    ),
    !!s.weeklyDownloads && (
      <span key="d" className="inline-flex items-center gap-0.5" title={fmt(t.card.downloadsTitle, { n: num(s.weeklyDownloads, lang) })}>
        <Icon name="download" size={13} />
        {fmt(t.card.downloadsShort, { n: compact(s.weeklyDownloads, lang) })}
      </span>
    ),
  ].filter(Boolean);
  return (
    <div data-tour="card" className="fade-in group relative flex min-w-0 flex-col rounded-card border border-line bg-bg p-5 transition-[border-color,box-shadow] duration-200 hover:border-fg/20 hover:shadow-[0_2px_12px_rgb(0_0_0/0.05)]">
      <div className="flex min-w-0 items-center gap-3.5">
        <ServerIcon icon={cardIcon(s)} name={s.name} title={s.title} size={42} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link href={itemHref(s.name, s.type)} className="truncate text-[16px] font-semibold tracking-[-0.015em] after:absolute after:inset-0 after:rounded-card">
              {s.title}
            </Link>
            {badge && <span className="shrink-0 rounded-[5px] bg-surface px-1.5 text-[10px] font-semibold leading-[16px] text-muted">{t.card.types[s.type] ?? s.type}</span>}
          </div>
          <div className="mt-1 flex min-w-0 items-center text-[12.5px] text-muted">
            <Maker s={s} t={t} />
            {s.featured && s.type !== "stack" && (
              <span title={t.card.officialTip} className="ml-1.5 flex shrink-0 items-center gap-0.5 font-medium text-fg/85">
                <Icon name="verified" size={14} className="text-fg" />
                {t.card.official}
              </span>
            )}
          </div>
        </div>
        {m.text && (
          <span className="relative shrink-0 self-start text-[12px] tabular-nums text-muted" title={m.title} suppressHydrationWarning>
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
            className="relative z-10 -m-1 shrink-0 self-start rounded-md p-1 text-muted hover:bg-surface hover:text-fg"
          >
            <Icon name="download" size={20} />
          </a>
        )}
      </div>
      <p className="mt-3.5 line-clamp-2 min-h-[2lh] text-[14px] leading-[1.55] text-muted">{s.description}</p>
      <div className="mt-4 flex min-w-0 items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden whitespace-nowrap text-[12.5px] text-muted">
          {meta.map((x, i) => (
            <span key={i} className="flex items-center">
              {x}
            </span>
          ))}
        </div>
        <BundleButton small item={{ name: s.name, title: s.title, type: s.type, level: s.signalLevel }} />
      </div>
    </div>
  );
}
