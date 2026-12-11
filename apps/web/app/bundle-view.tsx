"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CLIENTS } from "@/lib/install-config";
import { CLIENT_TARGETS } from "@/lib/item-install";
import { itemHref } from "@/lib/catalog-params";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { SITE } from "@/lib/site";
import { bundleHref, setBundle, useBundle } from "./bundle-store";
import { setClient, useClient } from "./client-pref";
import { Code } from "./code";
import { useI18n } from "./i18n";
import { ServerIcon, SignalBadge } from "./server-card";

export type BundleRow = { name: string; title: string; type: string; icon: string | null; signalCount: number; signalLevel: string | null; kinds: string[] | null };

// The bundle page. The URL (?items=) is the bundle being shown, so it is also the share link;
// it is "mine" (editable) when it matches what this browser saved.
export function BundleView({ names, rows, missing }: { names: string[]; rows: BundleRow[]; missing: string[] }) {
  const mine = useBundle();
  const router = useRouter();
  const client = useClient();
  const { t } = useI18n();
  const own = names.length > 0 && names.length === mine.length && names.every((n) => mine.includes(n));

  // Opened plainly (/bundle): show this browser's bundle.
  useEffect(() => {
    if (!names.length && mine.length) router.replace(bundleHref(mine));
  }, [names.length, mine, router]);

  if (!names.length)
    return mine.length ? <p className="text-muted">{t.common.loading}</p> : <p className="max-w-xl text-[15px] leading-7 text-muted">{t.bundle.empty}</p>;

  const update = (next: string[]) => {
    setBundle(next);
    router.replace(bundleHref(next));
  };
  const target = CLIENT_TARGETS[client];
  const skipped = rows.filter((r) => (r.type === "skill" && !target?.skills) || (r.type === "rule" && !target?.rules));
  const high = rows.filter((r) => r.signalLevel === "high");
  const needsKey = rows.some((r) => r.type !== "mcp");
  // @1.3, not @1: npx reuses a cached older 1.x, which would install only the first name and drop the rest.
  const command = `npx @duom/cli@1.3 add ${rows.map((r) => r.name).join(" ")} --client ${client}`;

  return (
    <div className="max-w-3xl space-y-8">
      {!own && (
        <div className="flex flex-wrap items-center gap-3 rounded-card border border-line px-4 py-3 text-[14px]">
          <span className="text-muted">{t.bundle.shared}</span>
          <button type="button" onClick={() => setBundle(names)} className="press h-9 rounded-full border border-line px-4 hover:bg-surface">
            {t.bundle.save}
          </button>
        </div>
      )}

      <ul className="divide-y divide-line rounded-card border border-line">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-3 px-3 py-2.5">
            <ServerIcon icon={r.icon} name={r.name} title={r.title} size={32} />
            <div className="min-w-0 flex-1">
              <Link href={itemHref(r.name, r.type)} className="font-medium hover:underline">
                {r.title}
              </Link>
              <p className="truncate font-mono text-[12px] text-muted">{r.name}</p>
            </div>
            <span className="hidden shrink-0 text-[12px] sm:inline">
              <SignalBadge count={r.signalCount} level={r.signalLevel} type={r.type} kinds={r.kinds} />
            </span>
            <span className="rounded border border-line px-1.5 text-[11px] leading-[18px] text-muted">{t.card.types[r.type]}</span>
            {own && (
              <button type="button" onClick={() => update(names.filter((n) => n !== r.name))} className="text-[13px] text-muted hover:text-fg">
                {t.bundle.remove}
              </button>
            )}
          </li>
        ))}
        {missing.map((m) => (
          <li key={m} className="flex items-center justify-between gap-3 px-3 py-2.5 text-[14px] text-muted">
            <span>{fmt(t.item.notInCatalog, { name: m })}</span>
            {own && (
              <button type="button" onClick={() => update(names.filter((n) => n !== m))} className="text-[13px] hover:text-fg">
                {t.bundle.remove}
              </button>
            )}
          </li>
        ))}
      </ul>

      {rows.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[15px] font-semibold">{t.bundle.install}</h2>
          <label className="flex flex-wrap items-center gap-2 text-[14px]">
            <span className="text-muted">{t.install.installFor}</span>
            <select value={client} onChange={(e) => setClient(e.target.value)} className="h-10 rounded-full border border-line bg-bg px-4 text-[15px] text-fg">
              {CLIENTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <Code
            text={command}
            wrap
            label={t.install.cliLabel}
            beforeCopy={() => !high.length || window.confirm(fmt(t.bundle.highConfirm, { list: high.map((r) => r.title).join("\n- ") }))}
          />
          <ul className="list-disc space-y-1 pl-5 text-[13px] text-muted">
            <li>{t.bundle.how}</li>
            {needsKey && (
              <li>
                {rich(t.bundle.keyNote, {
                  link: (
                    <Link href="/account/keys" className="text-fg underline">
                      {t.bundle.keyLink}
                    </Link>
                  ),
                })}
              </li>
            )}
            {skipped.length > 0 && <li>{fmt(t.bundle.skipNote, { client: CLIENTS.find((c) => c.id === client)!.label, list: skipped.map((r) => r.title).join(", ") })}</li>}
            {high.length > 0 && <li className="text-sev-high">{t.install.highConfirm}</li>}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold">{t.bundle.share}</h2>
        <p className="text-[13px] text-muted">{t.bundle.shareNote}</p>
        <Code text={`${SITE}${bundleHref(names)}`} wrap />
      </section>
    </div>
  );
}
