import { fmt } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import type { ToolList as Tools } from "@/lib/tools";

const FIRST = 6;

// What a remote server offers the agent, in its maker's own words (lib/tools.ts).
export async function ToolList({ tools }: { tools: Tools }) {
  const t = await getT();
  const row = (x: Tools["list"][number], i: number) => (
    <li key={i} className="py-2.5">
      <p className="break-all font-mono text-[13px]">{x.name}</p>
      {x.description && <p className="mt-0.5 break-words text-[13px] leading-5 text-muted">{x.description}</p>}
    </li>
  );
  const rest = tools.list.slice(FIRST);
  return (
    <section className="pt-10">
      <h2 className="text-[20px] font-semibold">
        {t.item.tools} <span className="font-normal text-muted">{tools.total}</span>
      </h2>
      <p className="mt-1 text-[13px] text-muted">{t.item.toolsNote}</p>
      <ul className="mt-2 divide-y divide-line">{tools.list.slice(0, FIRST).map(row)}</ul>
      {rest.length > 0 && (
        <details className="border-t border-line">
          <summary className="w-fit cursor-pointer py-3 text-[13px] text-muted hover:text-fg">{fmt(t.item.toolsMore, { n: rest.length })}</summary>
          <ul className="divide-y divide-line">{rest.map(row)}</ul>
        </details>
      )}
    </section>
  );
}
