import { getLang, getT } from "@/lib/i18n/server";
import type { Signal } from "@/lib/signals";
import { evidenceText, SEV, withLinks } from "./advisory-links";
import { SignalBadge } from "./server-card";

// Risk signals with their evidence, as on every detail page. `note` says what was checked; a server page says it at its top.
export async function SignalsPanel({ signals, count, level, note, type, kinds, codeRead }: { signals: Signal[]; count: number; level: string | null; note?: string; type: string; kinds?: string[]; codeRead?: boolean | null }) {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  return (
    <div className="border-t border-line pt-5">
      <h2 className="mb-3 flex items-center justify-between text-[15px] font-semibold">
        {/* Info signals are left out of the count elsewhere (lists, filters); here they are listed below, so they count. */}
        {t.signals.title} {count === 0 && signals.length > 0 ? <SignalBadge count={signals.length} level="info" /> : <SignalBadge count={count} level={level} type={type} kinds={kinds} codeRead={codeRead} />}
      </h2>
      {signals.length > 0 && (
        <ul className="mb-3 space-y-4">
          {signals.map((x, i) => (
            <li key={i} className="space-y-1 text-[14px] leading-relaxed">
              {/* What it means first; the evidence and the rule's id, for those who look it up, in small type under it. */}
              <p>
                <span className={`font-medium ${SEV[x.severity]}`}>{t.signals.severity[x.severity] ?? x.severity}</span> {t.signals.messages[x.message] ?? x.message}
              </p>
              <p className="break-words text-[12px] text-muted">{x.ruleId === "code.known-vuln" ? withLinks(x.evidence) : evidenceText(x, t, lang)}</p>
              <p className="font-mono text-[12px] text-muted">{x.ruleId}</p>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="text-[13px] text-muted">{note}</p>}
    </div>
  );
}
