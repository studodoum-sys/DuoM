import type { ServerJson } from "@/lib/install-config";
import Link from "@/app/lang-link";
import { PINNED } from "@/lib/code-scan";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { getLang } from "@/lib/i18n/server";
import { packagesOf } from "@/lib/reading";
import { verify } from "@/lib/verify";
import { sourceProof } from "@/lib/verify-source";
import { VERIFY_TEXT } from "@/lib/verify-text";
import { readingOf } from "./code-panel";
import { Icon } from "./material-icon";

type Item = Parameters<typeof verify>[0]["item"] & { serverJson: ServerJson };

// The one npm or PyPI package of a server, at a fixed version. The block names it: a Docker image or an address the
// server also has is not what was checked.
export const verifiable = (json: ServerJson) => {
  const [pkg, ...more] = packagesOf(json);
  return pkg?.version && !more.length && PINNED.test(pkg.version) ? { ...pkg, version: pkg.version } : null;
};

export async function Verified({ item }: { item: Item }) {
  const pkg = verifiable(item.serverJson);
  if (!pkg) return null;
  const [lang, read] = await Promise.all([getLang(), readingOf(item.serverJson)]);
  const { proof, origin } = await sourceProof(pkg.type, pkg.id, pkg.version, read?.r.archive ?? null);
  const steps = verify({ reading: read?.r ?? null, item, version: pkg.version, proof, origin });
  const n = steps.filter((s) => s.ok).length;
  const all = steps.length;
  const v = VERIFY_TEXT[lang];
  return (
    <details className="text-[14px]">
      <summary className={`w-fit cursor-pointer ${n === all ? "font-medium" : "text-muted hover:text-fg"}`}>{fmt(n === all ? v.pass : v.some, { n, all })}</summary>
      <ul className="mt-2.5 space-y-1.5">
        {steps.map((s) => (
          <li key={s.id} className={`flex items-start gap-2 ${s.ok ? "" : "text-muted"}`}>
            <span className="mt-0.5 w-4 shrink-0 text-center">{s.ok ? <Icon name="check" size={16} /> : s.ok === null ? "?" : <Icon name="close" size={16} />}</span>
            <span className="text-pretty">{s.ok && s.how ? v[s.how] : (s.ok ? v.yes : s.ok === null ? v.unknown : v.no)[s.id]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-pretty text-[13px] text-muted">
        {rich(v.about, { pkg: <span className="break-all font-mono text-[12px]">{pkg.id}@{pkg.version}</span> })}{" "}
        <Link href="/docs#risk" className="underline decoration-line underline-offset-2 hover:text-fg">{v.more}</Link>
      </p>
    </details>
  );
}
