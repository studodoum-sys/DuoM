import { getT } from "@/lib/i18n/server";
import type { Signal } from "@/lib/signals";
import { SignalBadge } from "./server-card";

// OSV advisory ids in a known-vulnerability signal's evidence link to their OSV page.
const ADVISORY = /\b((?:GHSA|PYSEC|MAL|CVE|OSV|RUSTSEC|GO)-[\w-]+)/;
const withLinks = (e: string) =>
  e.split(ADVISORY).map((p, i) =>
    i % 2 ? (
      <a key={i} href={`https://osv.dev/vulnerability/${p}`} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:decoration-fg">
        {p}
      </a>
    ) : (
      p
    ),
  );

const SEV = { high: "text-sev-high", medium: "text-sev-medium", low: "text-sev-low", info: "text-sev-info" };

// Risk signals with their evidence, as on every detail page. `note` says what was checked.
export async function SignalsPanel({ signals, count, level, note, type, kinds, codeRead, checks }: { signals: Signal[]; count: number; level: string | null; note: string; type: string; kinds?: string[]; codeRead?: boolean | null; checks?: [string, string][] }) {
  const t = await getT();
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <h2 className="mb-2 flex justify-between font-semibold">
        {t.signals.title} <SignalBadge count={count} level={level} type={type} kinds={kinds} codeRead={codeRead} />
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
      {checks && (
        <div className="mb-3 border-t border-line pt-3 text-xs">
          <h3 className="mb-1.5 font-semibold">{t.item.checksTitle}</h3>
          <dl className="space-y-1">
            {checks.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="shrink-0 text-muted">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <p className="text-xs text-muted">{note}</p>
    </div>
  );
}
