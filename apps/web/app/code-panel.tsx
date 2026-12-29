import Link from "next/link";
import { cache, type ReactNode } from "react";
import { type Found, KINDS, OWN, UNKNOWN } from "@/lib/abilities-shared";
import { canText } from "@/lib/changes";
import { fmt } from "@/lib/i18n/config";
import { rich } from "@/lib/i18n/rich";
import { getT } from "@/lib/i18n/server";
import type { ServerJson } from "@/lib/install-config";
import { newerRelease } from "@/lib/latest";
import { packagesOf, savedReading } from "@/lib/reading";
import { compareHref } from "@/lib/versions";
import { CodeLink, Rows, Values } from "./code-values";
import { ToolList } from "./tool-list";

// Said even when nothing was found: "runs no programs" is an answer people look for.
const ALWAYS = new Set(["hosts", "runs", "writes", "deletes"]);

// Read once for the short version above the install panel and the full one below it.
export const readingOf = cache(async (json: ServerJson) => {
  const pkg = packagesOf(json)[0];
  const version = pkg && (pkg.version ?? (await newerRelease(pkg.type, pkg.id, "0.0.0")));
  const r = version ? await savedReading(pkg.type, pkg.id, version, true) : null;
  if (!r?.files) return null;
  const declared = new Set((json.packages ?? []).flatMap((p) => p.environmentVariables ?? []).map((v) => v.name));
  return { r, said: r.env.filter((e) => declared.has(e.value)), unsaid: r.env.filter((e) => !declared.has(e.value)) };
});

const SECRET = /KEY|TOKEN|SECRET|PASSWORD/;

// The same in four lines, before the install panel: what to know before installing (most visitors land on a server's page).
export async function CodeSummary({ json }: { json: ServerJson }) {
  const [t, read] = await Promise.all([getT(), readingOf(json)]);
  if (!read) return null;
  const c = t.code;
  const { r } = read;
  const first = (kind: "hosts" | "runs" | "env", found: Found[]) => {
    const named = found.map((f) => f.value).filter((v) => !v.includes(UNKNOWN) && v !== OWN);
    if (!named.length) return found.length ? c.unknown[kind] : c.none;
    const name = <span className="break-all font-mono text-[13px]">{named[0]}</span>;
    return named.length > 1 ? rich(c.short.more, { first: name, n: named.length - 1 }) : name;
  };
  const unsaid = read.unsaid.filter((e) => !e.value.includes(UNKNOWN)).sort((a, b) => Number(SECRET.test(b.value)) - Number(SECRET.test(a.value)));
  const rows: [string, ReactNode][] = [
    [c.kinds.hosts, first("hosts", r.hosts)],
    ...(unsaid.length ? [[c.short.env, first("env", unsaid)] satisfies [string, ReactNode]] : []),
    [c.short.files, r.writes.length && r.deletes.length ? c.short.both : r.writes.length ? c.short.writes : r.deletes.length ? c.short.deletes : c.none],
    [c.short.runs, first("runs", r.runs)],
  ];
  return (
    <>
      <h2 className="text-[20px] font-semibold">{c.title}</h2>
      <dl className="mt-3 space-y-2.5 text-[14px] leading-5">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[112px_minmax(0,1fr)] gap-x-4 sm:grid-cols-[160px_minmax(0,1fr)]">
            <dt className="text-muted">{k}</dt>
            <dd className="min-w-0">{v}</dd>
          </div>
        ))}
      </dl>
      <a href="#code" className="mt-3.5 inline-block text-[13px] text-muted underline decoration-line underline-offset-2 hover:text-fg">
        {c.short.see}
      </a>
    </>
  );
}

// What the code of the server's package does and which tools it has (lib/reading.ts), read ahead by the nightly job.
// Nothing shows for a package that was not read, or that holds no JavaScript or Python (a launcher for a binary).
export async function CodePanel({ json, tools }: { json: ServerJson; tools: boolean }) {
  const t = await getT();
  const c = t.code;
  const read = await readingOf(json);
  if (!read) return null;
  const { r, said, unsaid } = read;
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
      <section id="code" className="scroll-mt-24 pt-10">
        <h2 className="text-[20px] font-semibold">{c.detail}</h2>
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
