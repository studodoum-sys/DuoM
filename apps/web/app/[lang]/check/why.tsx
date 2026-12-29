"use client";

import { useState, type Ref } from "react";
import { useI18n } from "@/app/i18n";
import { Icon } from "@/app/material-icon";
import type { Cause, Why } from "@/lib/connect";
import type { ConnectText } from "@/lib/connect-text";

type Line = { why: string; v?: string; todo?: string };

// Over the report: why a server does not connect, and the config written right. On /check only for a mistake that does stop a
// server (lib/connect.ts); wherever an error message was pasted, or on /errors, also for what is only worth a look.
// title: over an example.
export function WhyNot({ why: { problem, states, causes, fixed }, text: x, servers, title, heading }: { why: Why; text: ConnectText; servers: number; title?: string; heading?: Ref<HTMLHeadingElement> }) {
  const said = (c: Cause): Line => ({ ...x.causes[c.id], v: c.v, ...(c.fixed && fixed && { todo: undefined }) });
  const failing = Object.entries(states ?? {}).flatMap(([name, p]) => (p ? [{ name, p }] : []));
  const sure = causes.some((c) => c.sure);
  const names = [...new Set([undefined, ...causes.map((c) => c.server), ...failing.map((f) => f.name)])];
  const rows = names
    .map((name) => {
      const own = causes.filter((c) => c.server === name);
      const lines: Line[] = own.map(said);
      const p = name === undefined ? problem : failing.find((f) => f.name === name)?.p;
      if (p && !(name === undefined ? sure : own.some((c) => c.sure))) lines.unshift(x.errors[p.id]); // what the message means, unless the config already says why
      return { name, lines };
    })
    .filter((r) => r.lines.length);
  const works = !!states && !failing.length;

  return (
    <section className="min-w-0">
      <h2 ref={heading} tabIndex={-1} className="scroll-mt-8 text-balance text-[20px] font-semibold tracking-[-0.02em] outline-none! [&:lang(ja),&:lang(zh)]:break-keep">
        {title ?? (works ? x.allWork : sure || failing.length ? x.found : problem && !causes.length ? x.meaning : causes.length ? x.look : x.nothing)}
      </h2>
      {!rows.length && !works && <p className="mt-2 text-pretty text-[15px] leading-relaxed text-muted">{x.nothingTodo}</p>}
      <ul className="mt-3 divide-y divide-line">
        {rows.map((r) => (
          <li key={r.name ?? ""} className="fade-in space-y-3 py-4">
            {r.name && (servers > 1 || states) && <h3 className="break-words font-mono text-[13px] text-muted">{r.name}</h3>}
            {r.lines.map((l, i) => (
              <div key={i} className="space-y-1">
                <p className="text-pretty text-[15px] font-semibold leading-6 tracking-[-0.01em]">
                  <Said text={l.why} v={l.v} />
                </p>
                {l.todo && <p className="text-pretty text-[14px] leading-6 text-muted">{l.todo}</p>}
              </div>
            ))}
          </li>
        ))}
      </ul>
      {fixed && <Fixed fixed={fixed} text={x} left={causes.flatMap((c) => (c.v && ["blank", "empty"].includes(c.id) ? [c.v] : []))} />}
      <p className="mt-3 text-pretty text-[13px] leading-5 text-muted">
        {title ? null : servers ? x.limit : x.addConfig}
      </p>
    </section>
  );
}

function Said({ text, v = "" }: { text: string; v?: string }) {
  const [before, after] = text.split("{v}");
  return after === undefined ? (
    before
  ) : (
    <>
      {before}
      <code className="break-words font-mono text-[13px]">{v}</code>
      {after}
    </>
  );
}

// The config written right, in grey with the new lines in white. left: what only the reader can fill in.
function Fixed({ fixed: { text, whole, changed }, text: x, left }: { fixed: NonNullable<Why["fixed"]>; text: ConnectText; left: string[] }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 6000);
    } catch {
      window.prompt(x.copy, text); // the browser refused: copy by hand
    }
  }
  return (
    <div className="border-t border-line pb-3 pt-5">
      <h3 className="text-[17px] font-semibold tracking-[-0.02em]">{x.fixed}</h3>
      <p className="mt-1 text-pretty text-[14px] leading-6 text-muted">{whole ? x.whole : x.part}</p>
      {left.length > 0 && (
        <p className="mt-1 text-pretty text-[14px] leading-6">
          <Said text={x.left} v={left.join(", ")} />
        </p>
      )}
      {/* a whole small config; a longer one ends in half a line, so that it shows there is more */}
      <pre className="mt-3 max-h-[430px] overflow-auto font-mono text-[12px] leading-5 text-muted">
        {text.split("\n").map((l, i) => (
          <span key={i} className={changed.includes(i) ? "font-semibold text-fg" : undefined}>
            {l}
            {"\n"}
          </span>
        ))}
      </pre>
      <button type="button" onClick={() => void copy()} className="press btn btn-main mt-3">
        <Icon name={copied ? "check" : "contentCopy"} size={16} />
        <span aria-live="polite">{copied ? t.common.copied : x.copy}</span>
      </button>
    </div>
  );
}
