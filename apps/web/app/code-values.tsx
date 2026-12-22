import type { ReactNode } from "react";
import { type Found, type Kind, OWN, UNKNOWN } from "@/lib/abilities-shared";
import { fmt } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/en";
import type { Reading } from "@/lib/reading";
import { codeLink } from "@/lib/versions";

const FIRST = 8;

// Opens the published file at the line something was found on.
export function CodeLink({ r, at, children, className = "" }: { r: Reading; at: string; children: ReactNode; className?: string }) {
  const href = codeLink(r, at);
  return href ? (
    <a href={href} title={at} target="_blank" rel="noopener noreferrer nofollow" className={`underline decoration-line underline-offset-[3px] hover:decoration-fg ${className}`}>
      {children}
    </a>
  ) : (
    <span title={at} className={className}>{children}</span>
  );
}

// Addresses, settings, programs or files found in one version of a package, each with the line it comes from.
export function Values({ r, kind, found, t }: { r: Reading; kind: Kind; found: Found[]; t: Dict }) {
  const name = (v: string) => (v === UNKNOWN ? (t.code.unknown[kind] ?? v) : v === OWN ? t.code.own : v.split(UNKNOWN).join("…"));
  const item = (f: Found) => (
    <li key={f.value} className="min-w-0 break-words">
      <CodeLink r={r} at={f.at[0]} className={f.value === UNKNOWN || f.value === OWN ? "text-muted" : "break-all font-mono text-[12px]"}>
        {name(f.value)}
      </CodeLink>
    </li>
  );
  const rest = found.slice(FIRST);
  return (
    <>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">{found.slice(0, FIRST).map(item)}</ul>
      {rest.length > 0 && (
        <details>
          <summary className="mt-1 w-fit cursor-pointer text-muted hover:text-fg">{fmt(t.item.toolsMore, { n: rest.length })}</summary>
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{rest.map(item)}</ul>
        </details>
      )}
    </>
  );
}

// Label and value in two columns, as in the details of a server page; on phones the label sits above.
export const Rows = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="space-y-3 text-[13px] leading-5">
    {rows.map(([k, v]) => (
      <div key={k} className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[132px_minmax(0,1fr)]">
        <dt className="text-muted">{k}</dt>
        <dd className="min-w-0">{v}</dd>
      </div>
    ))}
  </dl>
);
