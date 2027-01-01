// What every guide is made of.
import Link from "next/link";
import type { ReactNode } from "react";
import { itemHref } from "@/lib/catalog-params";

// `servers`: catalog names whose page links to this guide. `make`: about making something, no server gets connected.
export type Guide = { slug: string; title: string; description: string; updated: string; body: ReactNode; servers?: string[]; make?: true };

export const to = (href: string, text: string) => (
  <Link href={href} className="text-fg underline">
    {text}
  </Link>
);
export const server = (name: string, text: string) => to(`/ko${itemHref(name, "mcp")}`, text);
export const out = (href: string, text: string) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-fg underline">
    {text}
  </a>
);

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    // The page lets every line break anywhere, which made a narrow column one letter wide ("무 / 료").
    <table className="wrap-break-word [&_a]:wrap-anywhere [&_code]:wrap-anywhere">
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
