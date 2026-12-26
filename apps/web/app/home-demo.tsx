"use client";

import Link from "@/app/lang-link";
import { useEffect, useRef, useState } from "react";
import { SEV } from "@/app/advisory-links";
import { Icon } from "@/app/material-icon";
import { ServerIcon } from "@/app/server-card";
import type { HomeText } from "@/lib/home-text";

export type DemoRow = { name: string; title: string; icon: string | null; by: string; downloads: string };

// How long each beat of the four scenes lasts: choose, read, paste the config you use, see its problems and the versions to use.
const SCENES = [
  [700, 700, 700, 1000, 450],
  [700, 650, 650, 650, 2600],
  [900, 1100, 3000],
  [900, 900, 650, 1000, 3800],
];
// What /check and its "Pin versions" said about CONFIG on 2026-12-25; no version was recommended for the second one.
const FOUND = [
  ["linear", "mcp-remote@0.1.15", "high", "⬣", "0.19.0"],
  ["github", "GITHUB_TOKEN", "medium", "▲", ""],
  ["playwright", "@playwright/mcp@latest", "info", "●", "0.0.88"],
] as const;
const CONFIG = `{ "mcpServers": {
  "linear": { "command": "npx", "args": [
    "mcp-remote@0.1.15",
    "https://mcp.linear.app/mcp"] },
  "github": { "command": "npx", "args": [
    "@modelcontextprotocol/server-github"],
    "env": { "GITHUB_TOKEN": "ghp_••••••" } },
  "playwright": { "command": "npx", "args": [
    "@playwright/mcp@latest"] }
} }`.split(/(mcp-remote@0\.1\.15|GITHUB_TOKEN|@playwright\/mcp@latest)/); // the odd parts are what the check then names

// The home page's first screen: DuoM at work, playing by itself. Every result in it is one DuoM really gave.
export function HomeDemo({ text: d, findings, rows, pick }: { text: HomeText["demo"]; findings: string[]; rows: DemoRow[]; pick: number }) {
  const root = useRef<HTMLDivElement>(null);
  const [[scene, beat], setAt] = useState<[number, number]>([0, 0]);
  const [seen, setSeen] = useState(true);

  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.2 });
    if (root.current) o.observe(root.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!seen) return;
    const id = setTimeout(() => setAt(beat + 1 < SCENES[scene].length ? [scene, beat + 1] : [(scene + 1) % SCENES.length, 0]), SCENES[scene][beat]);
    return () => clearTimeout(id);
  }, [scene, beat, seen]);

  const cur = scene === 0 ? Math.max(0, pick - 3 + Math.min(beat, 3)) : pick;
  const on = (s: number, from = 0) => scene === s && beat >= from;
  const show = (yes: boolean) => ({ "data-show": yes });
  return (
    <div ref={root} className="absolute inset-0 flex flex-col pt-7 lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-10 lg:px-6 lg:pt-0">
      <p className="sr-only">{d.alt}</p>
      {/* Beside the demo on wide screens, tabs above it on phones. The line fills up while its scene plays. */}
      <ol data-paused={!seen} className="demo-steps pointer-events-auto mx-6 flex border-b border-line lg:mx-0 lg:block lg:self-center lg:border-b-0 lg:border-l">
        {d.steps.map((s, i) => (
          <li key={s.name} className="flex-1">
            <button
              type="button"
              aria-pressed={i === scene}
              onClick={() => setAt([i, 0])}
              style={{ "--len": `${SCENES[i].reduce((a, b) => a + b)}ms` } as React.CSSProperties}
              className="press relative w-full pb-3 pt-2 text-center text-muted transition-colors hover:text-fg aria-pressed:text-fg lg:py-3 lg:pl-6 lg:text-left"
            >
              <span className="block text-[15px] font-semibold tracking-[-0.02em] lg:text-[22px] lg:leading-tight">{s.name}</span>
              <span className="mt-1 hidden text-[14px] leading-snug text-muted lg:block">{s.text}</span>
            </button>
          </li>
        ))}
      </ol>
      <div aria-hidden data-list={scene === 0} className="demo-view pointer-events-none relative min-h-0 flex-1 overflow-hidden">
        {/* 1 and 2: the list stops at one server, and that same card is then read. */}
        <div className="demo-scene" {...show(scene < 2)}>
          {rows.map((r, i) => {
            const off = i - cur;
            const chosen = i === pick && (scene === 1 || (scene === 0 && beat >= 3));
            return (
              // People click these cards, so they lead to the real page. Not for the keyboard: the same servers are links right below.
              <Link
                key={r.name}
                href={`/servers/${r.name}`}
                prefetch={false}
                tabIndex={-1}
                className="demo-card demo-move absolute flex items-center gap-4 rounded-[22px] border bg-surface px-4 sm:gap-6 sm:px-7"
                data-chosen={chosen}
                data-reading={chosen && scene === 1 && beat < 4}
                style={{
                  pointerEvents: chosen || (scene === 0 && Math.abs(off) < 2) ? "auto" : "none",
                  opacity: scene > 0 ? Number(chosen) : ([1, 0.4, 0.12][Math.abs(off)] ?? 0),
                  transform: scene > 0 ? "translateY(calc(var(--row) * -1.35 + var(--drop)))" : `translateY(calc(var(--row) * ${off})) scale(${chosen ? (beat === 4 ? 1.01 : 1.05) : 1 - Math.abs(off) * 0.04})`,
                }}
              >
                <ServerIcon icon={r.icon} name={r.name} title={r.title} size={64} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[18px] font-semibold tracking-[-0.02em] sm:text-[30px]">{r.title}</span>
                  <span className="block truncate text-[13px] text-muted sm:text-[19px]">{r.by}</span>
                </span>
                <span className="hidden shrink-0 text-[19px] tabular-nums text-muted sm:block">{r.downloads}</span>
              </Link>
            );
          })}
          <ul className="demo-checks absolute space-y-3 sm:space-y-4">
            {d.read.map((label, i) => (
              <li key={label} className="demo-in flex items-center justify-between gap-6 text-[16px] sm:text-[23px]" {...show(on(1, i + 1))}>
                <span>{label}</span>
                <span className="flex items-center gap-2 text-muted"><Icon name="check" size={20} />{d.ok}</span>
              </li>
            ))}
            <li className="demo-in border-t border-line pt-3 sm:pt-4" {...show(on(1, 4))}>
              <span className="block text-[18px] font-semibold sm:text-[28px]">{d.none}</span>
              <span className="block text-[13px] text-muted sm:text-[16px]">{d.note}</span>
            </li>
          </ul>
          <svg viewBox="0 0 24 24" width="38" height="38" className="demo-cursor demo-move absolute" style={on(0, 3) ? { opacity: 1, transform: `translate(40px, 14px) scale(${beat === 4 ? 0.86 : 1})` } : { opacity: 0, transform: "translate(230px, 190px)" }}>
            <path d="M5 2.5v17l4.6-4.4 2.9 6.6 2.7-1.2-2.9-6.5h6.3z" fill="#fff" stroke="#0d0c0c" strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
        </div>

        {/* 3 and 4: a config is pasted, then its servers are checked one by one. Like the cards, both lead to the real page. */}
        <div className="demo-scene demo-top" {...show(scene === 2)}>
          <Link href="/check" prefetch={false} tabIndex={-1} className="demo-wide block font-mono" style={{ pointerEvents: scene === 2 ? "auto" : "none" }}>
            <span className="block pb-4 text-[14px] text-muted sm:pb-6 sm:text-[18px]">~/.cursor/mcp.json</span>
            <span className="relative block border-t border-line pt-4 text-[12px] leading-[1.75] sm:pt-6 sm:text-[17px]">
              <span className={on(2, 1) ? "hidden" : "absolute"}><span className="demo-caret blink" /></span>
              <span className="demo-in block whitespace-pre-wrap break-words text-muted" {...show(on(2, 1))}>{CONFIG.map((x, i) => (i % 2 ? <span key={x} className="font-semibold text-fg">{x}</span> : x))}</span>
            </span>
            <span className="demo-in block pt-4 font-sans text-[14px] text-muted sm:pt-6 sm:text-[18px]" {...show(on(2, 2))}>{d.keys}</span>
          </Link>
        </div>
        <div className="demo-scene demo-top" {...show(scene === 3)}>
          <Link href="/check" prefetch={false} tabIndex={-1} className="demo-wide block" style={{ pointerEvents: scene === 3 ? "auto" : "none" }}>
            <p className="pb-4 font-mono text-[14px] text-muted sm:pb-6 sm:text-[18px]">~/.cursor/mcp.json</p>
            <ul>
              {FOUND.map(([name, what, level, shape, use], i) => (
                <li key={name} className="relative flex gap-4 border-t border-line py-4 sm:gap-6 sm:py-5">
                  <span className={`demo-in w-6 shrink-0 text-center text-[20px] leading-7 sm:text-[26px] sm:leading-9 ${SEV[level]}`} {...show(on(3, i + 1))}>{shape}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-semibold leading-7 tracking-[-0.02em] sm:text-[26px] sm:leading-9">{name}</span>
                    <span className="demo-in block text-[14px] sm:text-[18px]" {...show(on(3, i + 1))}>{findings[i]}</span>
                  </span>
                  <span className="absolute right-0 top-4 text-right font-mono text-[14px] leading-7 sm:static sm:shrink-0 sm:text-[15px] sm:leading-9">
                    <span className="hidden text-muted sm:block">{what}</span>
                    {use && <span className="demo-in block font-semibold sm:text-[18px] sm:leading-7" {...show(on(3, 4))}>→ {use}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </Link>
        </div>
      </div>
    </div>
  );
}

// Its children rise in, one after another, when it comes into view.
export function InView({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true); }, { threshold: 0.1 });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return <div ref={ref} data-seen={seen} className={`in-view ${className}`}>{children}</div>;
}

// The four kinds of things in the catalog. On wide screens scrolling walks through them (.kinds in globals.css).
export function Kinds({ items }: { items: { href: string; name: string; text: string; count: React.ReactNode; scene: React.ReactNode }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    const pick = () => {
      const el = ref.current;
      const stage = el?.firstElementChild;
      if (!el || !stage) return;
      const room = el.offsetHeight - stage.clientHeight;
      const gone = stage.getBoundingClientRect().top - el.getBoundingClientRect().top;
      if (room > 0) setAt(Math.min(items.length - 1, Math.floor((gone / room) * items.length)));
    };
    pick();
    addEventListener("scroll", pick, { passive: true });
    return () => removeEventListener("scroll", pick);
  }, [items.length]);
  return (
    <div ref={ref} className="kinds" style={{ "--n": items.length } as React.CSSProperties}>
      <ul className="kinds-stage space-y-20 lg:space-y-0">
        {items.map((x, i) => (
          <li key={x.href} data-at={i < at ? "before" : i === at ? "now" : "after"}>
            <Link href={x.href} onFocus={() => setAt(i)} className="group block">
              <h3 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.035em] sm:text-[48px]">{x.name}</h3>
              <div className="kinds-more">
                <div>
                  <p className="max-w-md text-pretty pt-3 text-[16px] leading-relaxed text-muted sm:text-[18px]">{x.text}</p>
                  <p className="flex items-center gap-1 pt-3 text-[15px] font-semibold group-hover:underline">
                    {x.count}
                    <Icon name="chevronRight" size={18} />
                  </p>
                </div>
              </div>
            </Link>
            <div aria-hidden className="kinds-scene mt-6 h-[360px] sm:h-[460px]">{x.scene}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// One dot for each listed MCP server, the ones with a risk signal in its color, and a light that keeps passing over them.
export function RiskField({ total, high, medium, low, className = "h-[300px] w-full sm:h-[440px]" }: { total: number; high: number; medium: number; low: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !total) return;
    const css = getComputedStyle(el);
    const color = (v: string) => css.getPropertyValue(v).trim();
    let base: HTMLCanvasElement, lit: HTMLCanvasElement, frame = 0, start = 0;
    const layer = (gray: number) => {
      const c = document.createElement("canvas");
      c.width = el.width;
      c.height = el.height;
      const g = c.getContext("2d");
      if (!g) return c;
      const pitch = Math.sqrt((c.width * c.height) / total);
      const cols = Math.ceil(c.width / pitch);
      const dot = (i: number, size: number) => g.fillRect((i % cols) * pitch + (pitch - size) / 2, Math.floor(i / cols) * pitch + (pitch - size) / 2, size, size);
      g.fillStyle = `rgb(255 255 255 / ${gray})`;
      for (let i = 0; i < total; i++) dot(i, pitch * 0.5);
      // Scattered, but in the same places on every visit: a small seeded random sequence.
      const px = devicePixelRatio;
      let seed = 7;
      for (const [n, v, size] of [[low, "--color-sev-low", 1], [medium, "--color-sev-medium", 1], [high, "--color-sev-high", 3]] as const) {
        g.fillStyle = color(v);
        for (let i = 0; i < n; i++) dot((seed = (seed * 48271) % 2147483647) % total, size * Math.max(pitch * 0.9, (c.width / px < 640 ? 1.6 : 2.6) * px));
      }
      return c;
    };
    const draw = (now: number) => {
      start ||= now;
      const w = el.width, band = w * 0.22;
      const x = (((now - start) / 7000) % 1) * (w + band * 2) - band;
      ctx.clearRect(0, 0, w, el.height);
      ctx.drawImage(base, 0, 0);
      const from = Math.max(0, Math.floor(x - band)), width = Math.floor(Math.min(w, x) - from);
      // The light is strongest at its front edge and fades behind it.
      for (let s = 0; s < 12 && width > 0; s++) {
        const a = Math.max(from, Math.floor(x - band + (band * s) / 12)), b = Math.min(w, Math.floor(x - band + (band * (s + 1)) / 12));
        if (b <= a) continue;
        ctx.globalAlpha = (s + 1) / 12;
        ctx.drawImage(lit, a, 0, b - a, el.height, a, 0, b - a, el.height);
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    const size = () => {
      el.width = el.clientWidth * devicePixelRatio;
      el.height = el.clientHeight * devicePixelRatio;
      if (!el.width || !el.height) return; // hidden (sign-in on phones): drawing an empty canvas throws
      base = layer(0.2);
      lit = layer(0.75);
      ctx.drawImage(base, 0, 0);
    };
    const r = new ResizeObserver(size);
    r.observe(el);
    size();
    const o = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame(draw);
    });
    o.observe(el);
    return () => { r.disconnect(); o.disconnect(); cancelAnimationFrame(frame); };
  }, [total, high, medium, low]);
  return <canvas ref={ref} aria-hidden className={`block ${className}`} />;
}
