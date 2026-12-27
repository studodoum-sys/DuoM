import { dateLong } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/en";
import { fixedIn } from "@/lib/maker";
import { advisoryUrl } from "@/lib/site";

// Advisory ids in a signal's evidence link to their page, and a package's npm or PyPI address to itself.
const ADVISORY = /\b((?:GHSA|PYSEC|MAL|CVE|OSV|RUSTSEC|GO)-[\w-]+|https:\/\/(?:www\.npmjs\.com\/package|pypi\.org\/project)\/[\w@./-]+)/;
export const withLinks = (e: string) =>
  e.split(ADVISORY).map((p, i) =>
    i % 2 ? (
      <a key={i} href={p.startsWith("https:") ? p : advisoryUrl(p)} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:decoration-fg">
        {p}
      </a>
    ) : (
      p
    ),
  );

// The evidence in the reader's language where it is words, not code.
export function evidenceText(s: { ruleId?: string; evidence: string }, t: Dict, lang: string) {
  const f = s.ruleId === "code.newer-release" ? fixedIn(s.evidence) : null;
  if (f) return fmt(f.since ? t.signals.fixedSince : t.signals.fixed, { v: f.version, date: f.since ? dateLong(new Date(f.since), lang) : "" });
  return s.evidence.replace("(guessed from the description)", `(${t.signals.guessed})`);
}

// Whose word it is when the public list has no such advisory yet: a team that makes an exception writes that down too.
export const sourceNote = (only: "all" | number | undefined, t: Dict) => (only === "all" ? t.check.makerOnly : only ? fmt(t.fixed.notInOsv, { n: only }) : null);

export const SEV = { high: "text-sev-high", medium: "text-sev-medium", low: "text-sev-low", info: "text-sev-info" };
