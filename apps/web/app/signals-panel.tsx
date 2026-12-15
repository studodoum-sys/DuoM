import { getT } from "@/lib/i18n/server";
import type { Signal } from "@/lib/signals";
import { SEV, withLinks } from "./advisory-links";
import { SignalBadge } from "./server-card";

// Risk signals with their evidence, as on every detail page. `note` says what was checked.
export async function SignalsPanel({ signals, count, level, note, type, kinds, codeRead }: { signals: Signal[]; count: number; level: string | null; note: string; type: string; kinds?: string[]; codeRead?: boolean | null }) {
  const t = await getT();
  return (
    <div className="border-t border-line pt-5">
      <h2 className="mb-3 flex justify-between text-[13px] font-semibold">
        {/* Info signals are left out of the count elsewhere (lists, filters); here they are listed below, so they count. */}
        {t.signals.title} {count === 0 && signals.length > 0 ? <SignalBadge count={signals.length} level="info" /> : <SignalBadge count={count} level={level} type={type} kinds={kinds} codeRead={codeRead} />}
      </h2>
      {signals.length > 0 && (
        <ul className="mb-3 space-y-2">
          {signals.map((x, i) => (
            <li key={i} className="text-xs">
              <div className={SEV[x.severity]}>
                {t.signals.severity[x.severity] ?? x.severity} · <span className="font-mono">{x.ruleId}</span>
              </div>
              <div>{t.signals.messages[x.message] ?? x.message}</div>
              <div className="break-all font-mono text-muted">{x.ruleId === "code.known-vuln" ? withLinks(x.evidence) : x.evidence}</div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">{note}</p>
    </div>
  );
}
