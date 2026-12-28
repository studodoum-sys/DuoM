import { dateLong } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/en";
import { fixedIn } from "@/lib/maker";
import type { Shown } from "@/lib/malware";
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
// And since when, in days ("2 months" would hide how long the list is behind); nothing on the first day.
export function sourceNote({ makerOnly: only, makerSince: since }: Pick<Shown, "makerOnly" | "makerSince">, t: Dict, lang: string) {
  if (!only) return null;
  const days = since ? Math.floor((Date.now() - Date.parse(since.at)) / 86_400_000) : 0;
  const when = days > 0 && since ? fmt(since.many ? t.check.makerOldest : t.check.makerSaid, { ago: new Intl.RelativeTimeFormat(lang).format(-days, "day") }) : "";
  const said = only === "all" ? t.check.makerOnly : fmt(t.fixed.notInOsv, { n: only });
  return said + (when && !said.endsWith("。") ? " " : "") + when;
}

export const SEV = { high: "text-sev-high", medium: "text-sev-medium", low: "text-sev-low", info: "text-sev-info" };
