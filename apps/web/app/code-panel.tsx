import Link from "next/link";
import type { ReactNode } from "react";
import { KINDS } from "@/lib/abilities-shared";
import { canText } from "@/lib/changes";
import { fmt } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import type { ServerJson } from "@/lib/install-config";
import { newerRelease } from "@/lib/latest";
import { packagesOf, savedReading } from "@/lib/reading";
import { compareHref } from "@/lib/versions";
import { CodeLink, Rows, Values } from "./code-values";
import { ToolList } from "./tool-list";

// Said even when nothing was found: "runs no programs" is an answer people look for.
const ALWAYS = new Set(["hosts", "runs", "writes", "deletes"]);

// What the code of the server's package does and which tools it has (lib/reading.ts), read ahead by the nightly job.
// Nothing shows for a package that was not read, or that holds no JavaScript or Python (a launcher for a binary).
export async function CodePanel({ json, tools }: { json: ServerJson; tools: boolean }) {
  const t = await getT();
  const c = t.code;
  const pkg = packagesOf(json)[0];
  const version = pkg && (pkg.version ?? (await newerRelease(pkg.type, pkg.id, "0.0.0")));
  const r = version ? await savedReading(pkg.type, pkg.id, version, true) : null;
  if (!r?.files) return null;

  const declared = new Set((json.packages ?? []).flatMap((p) => p.environmentVariables ?? []).map((v) => v.name));
  const said = r.env.filter((e) => declared.has(e.value));
  const unsaid = r.env.filter((e) => !declared.has(e.value));
  const rows = KINDS.flatMap((k): [string, ReactNode][] => {
    if (!r[k].length) return ALWAYS.has(k) ? [[c.kinds[k], <span key={k} className="text-muted">{c.none}</span>]] : [];
    if (k !== "env") return [[c.kinds[k], <Values key={k} r={r} kind={k} found={r[k]} t={t} />]];
    return [[c.kinds.env, (
      <div key={k} className="space-y-2">
        {said.length > 0 && <Values r={r} kind="env" found={said} t={t} />}
        {unsaid.length > 0 && (
          <div>
            <p className="text-muted">{c.undeclared}</p>
            <Values r={r} kind="env" found={unsaid} t={t} />
          </div>
        )}
      </div>
    )]];
  });
  if (r.install.length) rows.push([c.install, <span key="i" className="break-all font-mono text-[12px]">{r.install.join(", ")}</span>]);
  if (r.publisher) rows.push([c.publisher, <span key="p"><span className="font-mono text-[12px]">{r.publisher}</span> <span className="text-muted">({r.provenance ? c.signed : c.unsigned})</span></span>]);

  // What every tool can do is said once; under a tool stands only what sets it apart.
  const shared = r.tools.length > 1 ? KINDS.filter((k) => r.tools.every((x) => x.can.includes(k))) : [];
  const list = r.tools.map((x) => ({
    name: <CodeLink r={r} at={x.at}>{x.name}</CodeLink>,
    description: x.description,
    extra: [canText(x.can.filter((k) => !shared.includes(k)), t), x.readOnly ? c.readOnly : ""].filter(Boolean).join(", "),
  }));
  return (
    <>
      <section className="pt-10">
        <h2 className="text-[20px] font-semibold">{c.title}</h2>
        <p className="mt-1 max-w-[68ch] text-pretty text-[13px] text-muted">{fmt(c.note, { package: r.id, version: r.version, n: r.files })}</p>
        <div className="mt-5">
          <Rows rows={rows} />
        </div>
        <Link href={compareHref(r, { to: r.version })} prefetch={false} rel="nofollow" className="mt-4 inline-block text-[13px] text-muted underline decoration-line underline-offset-2 hover:text-fg">
          {c.compare}
        </Link>
      </section>
      {!tools && list.length > 0 && <ToolList tools={{ list, total: list.length }} note={shared.length ? `${c.toolsNote} ${fmt(c.allTools, { list: canText(shared, t) })}` : c.toolsNote} />}
    </>
  );
}
