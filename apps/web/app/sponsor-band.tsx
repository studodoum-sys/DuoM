import { getT } from "@/lib/i18n/server";
import { SPONSORS } from "@/lib/sponsors";

// The one place for sponsors: a labelled band between two sections of the home page and the skills tab. Never inside a
// list, on /check or on an item's page, where it could pass for a result.
export async function SponsorBand() {
  if (!SPONSORS.length) return null;
  const { sponsor: w } = await getT();
  return (
    <aside aria-label={w.label} className="space-y-3">
      <p className="flex flex-wrap items-baseline justify-between gap-x-6 text-[13px] text-muted">
        <span className="font-medium text-fg">{w.label}</span>
        {w.note}
      </p>
      <ul className={`grid gap-4 ${SPONSORS.length > 1 ? "md:grid-cols-2" : ""}`}>
        {SPONSORS.map((s) => (
          <li key={s.href}>
            <a href={s.href} target="_blank" rel="sponsored noopener noreferrer" className="press flex items-center gap-4 rounded-[24px] bg-surface p-5 hover:bg-line sm:px-7">
              {/* eslint-disable-next-line @next/next/no-img-element -- our own file */}
              <img src={s.logo} alt="" width={48} height={48} className="size-12 shrink-0 rounded-[10px]" />
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold">{s.name} ↗</span>
                <span className="block text-pretty text-[14px] text-muted">{s.text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
