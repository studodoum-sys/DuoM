import Link from "next/link";
import { useI18n } from "@/app/i18n";
import { UNKNOWN } from "@/lib/abilities-shared";
import type { Gains } from "@/lib/changes";
import { fmt } from "@/lib/i18n/config";
import { compareHref, type PackageName } from "@/lib/versions";

const SHOWN = 3;

// What changing the version does, before someone does it: the known problems that go away and, when DuoM has read the code of
// both versions, the addresses and programs that are new in it.
export function GainLines({ pkg, from, to, known, gains, className = "" }: { pkg: PackageName; from: string; to: string; known: number; gains: Gains | null | undefined; className?: string }) {
  const { t } = useI18n();
  const g = t.gains;
  // "*": decided while it runs.
  const line = (all: string[], unknown: string, some: string, none: string) =>
    all.length ? (
      <li className="wrap-anywhere">{fmt(some, { n: all.length, list: all.slice(0, SHOWN).map((v) => (v === UNKNOWN ? unknown : v.split(UNKNOWN).join("…"))).join(", ") + (all.length > SHOWN ? " …" : "") })}</li>
    ) : (
      <li className="text-muted">{none}</li>
    );
  return (
    <ul className={`space-y-0.5 text-[13px] leading-5 ${className}`}>
      {known > 0 && <li>{fmt(g.gone, { n: known })}</li>}
      {gains && line(gains.hosts, t.code.unknown.hosts, g.hosts, g.noHosts)}
      {gains && line(gains.runs, t.code.unknown.runs, g.runs, g.noRuns)}
      <li>
        <Link href={compareHref(pkg, { from, to })} className="text-muted underline decoration-line underline-offset-2 hover:decoration-fg">
          {t.code.compareNewer}
        </Link>
      </li>
    </ul>
  );
}
