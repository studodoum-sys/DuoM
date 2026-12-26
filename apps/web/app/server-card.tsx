"use client";

import { byline } from "@/lib/byline";

import Link from "@/app/lang-link";
import { useState } from "react";
import type { CardRow } from "@/lib/catalog";
import { itemHref } from "@/lib/catalog-params";
import { ago, compact, num } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n";
import { domainVerified } from "@/lib/popularity-score";
import { BundleButton } from "./bundle-button";
import { useI18n } from "./i18n";
import { Official } from "./official";
import { Icon } from "@/app/material-icon";
import { plainSummary } from "@/lib/skill-text";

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
      <img
        src={icon}
        alt=""
        style={box}
        loading="lazy"
        // An image that failed before the page became interactive never calls onError.
        ref={(el) => void (el?.complete && !el.naturalWidth && setBroken(true))}
        onError={() => setBroken(true)}
        className="shrink-0 rounded-[10px] border border-line bg-white object-contain"
      />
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

const codeUnread = (kinds: string[] | null | undefined, codeRead: boolean | null | undefined) => remoteOnly(kinds) || codeRead === false;

// A list says nothing for a server without signals, so it says when that is only because no code could be read.
function Unread({ s }: { s: CardRow }) {
  const { t } = useI18n();
  return s.type === "mcp" && !s.signalCount && codeUnread(s.kinds, s.codeRead) ? <span className="inline-block first-letter:uppercase" title={t.card.codeUnknownTip}>{t.card.codeUnknown}</span> : null;
}

// Never reads as a safety stamp: no signals is grey text with what was (and wasn't) checked in its tooltip.
// Signals keep the severity tokens, shape as well as color (⬣ high, ▲ medium, ● low).
export function SignalBadge({ count, level, type = "mcp", kinds, codeRead }: { count: number; level: string | null; type?: string; kinds?: string[] | null; codeRead?: boolean | null }) {
  const { t } = useI18n();
  if (!count)
    return (
      <span className="text-muted" title={type === "skill" ? t.card.noSignalsSkillTip : t.card.noSignalsTip}>
        {t.card.noSignals}
        {type === "mcp" && codeUnread(kinds, codeRead) && <span title={t.card.codeUnknownTip}> · {t.card.codeUnknown}</span>}
        {/* null: the code job has not reached it yet (undefined: a caller that doesn't know, such as the list card) */}
        {type === "mcp" && codeRead === null && !remoteOnly(kinds) && <span title={t.card.codePendingTip}> · {t.card.codePending}</span>}
      </span>
    );
  const [color, shape, word] =
    level === "high" ? ["text-sev-high", "⬣", t.card.high] : level === "medium" ? ["text-sev-medium", "▲", t.card.caution] : ["text-sev-low", "●", level === "low" ? t.signals.severity.low : t.card.info];
  return (
    <span className={`font-medium ${color}`} title={fmt(t.card.riskTip, { n: count, level: t.signals.severity[level ?? "info"] ?? level ?? "" })}>
      {shape} {word} {count}
    </span>
  );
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

const Downloads = ({ n }: { n: number }) => {
  const { t, lang } = useI18n();
  return (
    <span className="inline-flex items-center gap-0.5" title={fmt(t.card.downloadsTitle, { n: num(n, lang) })}>
      <Icon name="download" size={13} />
      {fmt(t.card.downloadsShort, { n: compact(n, lang) })}
    </span>
  );
};
const Stars = ({ n }: { n: number }) => {
  const { t, lang } = useI18n();
  return (
    <span className="inline-flex items-center gap-0.5">
      <Icon name="star" size={13} />
      {fmt(t.card.starsShort, { n: compact(n, lang) })}
    </span>
  );
};

// The time sorts show their time: it is the order itself.
const when = (s: CardRow, sort: string, t: Dict, lang: string) => (sort === "updated" ? ago(s.updatedAt, lang) : sort === "new" ? fmt(t.card.newShort, { ago: ago(s.firstSeenAt, lang) }) : null);

// One line of a list. Name, description and numbers each keep their own column, so any of them can be read straight down;
// the items have no pictures of their own, and in a grid of boxes only the boxes stood out. A phone stacks the same parts.
// Risk signals come before the numbers when there are some ("no signals" on nearly every row read as boilerplate). The time
// sorts show their time first, since it is the order itself. The whole row is a link (stretched from the title).
export function ServerRow({ s, sort = "popular", badge = false, category = true }: { s: CardRow; sort?: string; badge?: boolean; category?: boolean }) {
  const { t, lang } = useI18n();
  const skill = s.type === "skill";
  const numbers = [
    when(s, sort, t, lang),
    skill && s.installs != null && <span title={t.card.installsTip}>{fmt(t.card.installsShort, { n: compact(s.installs, lang) })}</span>,
    !!s.weeklyDownloads && <Downloads n={s.weeklyDownloads} />,
    skill && category && s.category && s.category !== "other" && t.categories[s.category],
    !skill && s.stars != null && <Stars n={s.stars} />,
  ]
    .filter(Boolean)
    .slice(0, 2);
  const risk = s.type === "mcp" && s.signalCount > 0;
  return (
    <li
      data-tour="card"
      className="fade-in group relative grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-t border-line py-4 first:border-t-0 md:grid-cols-[44px_minmax(0,5fr)_minmax(0,9fr)_auto_auto] md:gap-x-5"
    >
      <ServerIcon icon={s.icon} name={s.name} title={s.title} size={44} />
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-1.5">
          <Link
            href={itemHref(s.name, s.type)}
            className="truncate text-[16px] font-semibold tracking-[-0.015em] after:absolute after:inset-y-0 after:-inset-x-3 after:rounded-card after:transition-colors group-hover:after:bg-fg/[0.05]"
          >
            {s.title}
          </Link>
          {badge && <span className="shrink-0 text-[12px] text-muted">{t.card.types[s.type] ?? s.type}</span>}
        </div>
        <div className="mt-0.5 flex min-w-0 items-center text-[13px] text-muted">
          <Maker s={s} t={t} />
          {s.featured && s.type !== "stack" && <Official t={t} className="ml-1.5 text-fg/85" />}
        </div>
      </div>
      <p className="line-clamp-2 text-pretty text-[14px] leading-[1.55] text-muted max-md:order-1 max-md:col-span-2 max-md:col-start-2">{skill ? plainSummary(s.description) : s.description}</p>
      {/* Always there on wide screens, empty or not: it holds the column. */}
      <div className={`flex items-center gap-x-4 text-[13px] tabular-nums text-muted max-md:order-2 max-md:col-span-2 max-md:col-start-2 md:justify-end ${risk || numbers.length ? "" : "max-md:hidden"} ${s.type === "mcp" || badge ? "md:w-[188px]" : skill ? "md:w-[124px]" : ""}`}>
        {risk && (
          <span data-tour="risk" className="whitespace-nowrap">
            <SignalBadge count={s.signalCount} level={s.signalLevel} />
          </span>
        )}
        <Unread s={s} />
        <div className="flex gap-x-4 whitespace-nowrap md:w-[124px] md:flex-col md:items-end md:gap-y-0.5" suppressHydrationWarning>
          {numbers.map((x, i) => (
            <span key={i} className={i ? "" : "text-fg"}>
              {x}
            </span>
          ))}
        </div>
      </div>
      {/* badge: a list of mixed kinds, where only skills have a second button */}
      <div className={`flex items-center justify-end gap-2 max-md:col-start-3 max-md:row-start-1 ${badge ? "md:w-[68px]" : ""}`}>
        {skill && (
          // Above the stretched title link, so it downloads instead of opening the page.
          <a
            href={`/api/download/${s.name.split("/").map(encodeURIComponent).join("/")}`}
            download
            title={t.card.download}
            aria-label={`${t.card.download}: ${s.title}`}
            className="relative z-10 grid size-9 place-items-center rounded-btn text-muted hover:bg-fg/10 hover:text-fg"
          >
            <Icon name="download" size={20} />
          </a>
        )}
        <BundleButton small item={{ name: s.name, title: s.title, type: s.type, level: s.signalLevel }} />
      </div>
    </li>
  );
}

// An MCP server as a card: the MCP tab, and the maker's own entry on /submit. The whole card is a link (stretched from the title).
export function ServerCard({ s, sort = "popular" }: { s: CardRow; sort?: string }) {
  const { t, lang } = useI18n();
  const time = when(s, sort, t, lang);
  return (
    <div data-tour="card" className="fade-in group relative flex min-w-0 flex-col rounded-[20px] border border-fg/20 bg-surface p-[19px] transition-colors duration-200 hover:border-fg/35 hover:bg-line">
      <div className="flex min-w-0 items-center gap-3.5">
        <ServerIcon icon={s.icon} name={s.name} title={s.title} size={44} />
        <div className="min-w-0 flex-1 leading-tight">
          <Link href={itemHref(s.name, s.type)} className="block truncate text-[16px] font-semibold tracking-[-0.015em] after:absolute after:inset-0 after:rounded-[20px]">
            {s.title}
          </Link>
          <div className="mt-1 flex min-w-0 items-center text-[12.5px] text-muted">
            <Maker s={s} t={t} />
            {s.featured && <Official t={t} className="ml-1.5 text-fg/85" />}
          </div>
        </div>
        {time && (
          <span className="shrink-0 self-start text-[12px] tabular-nums text-muted" suppressHydrationWarning>
            {time}
          </span>
        )}
      </div>
      <p className="mt-3.5 line-clamp-2 text-[14px] leading-[1.55] text-muted sm:min-h-[2lh]">{s.description}</p>
      <div className="mt-4 flex min-w-0 items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden whitespace-nowrap text-[12.5px] text-muted">
          {s.signalCount > 0 && (
            <span data-tour="risk">
              <SignalBadge count={s.signalCount} level={s.signalLevel} />
            </span>
          )}
          <Unread s={s} />
          {s.stars != null && <Stars n={s.stars} />}
          {!!s.weeklyDownloads && <Downloads n={s.weeklyDownloads} />}
        </div>
        <BundleButton small item={{ name: s.name, title: s.title, type: s.type, level: s.signalLevel }} />
      </div>
    </div>
  );
}
