"use client";

import { useEffect, useRef } from "react";

type Turnstile = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void };
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<void> | undefined;
const load = () =>
  (loading ??= new Promise<void>((ok, fail) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => ((loading = undefined), fail(new Error("turnstile")));
    document.head.appendChild(s);
  }));

// Cloudflare Turnstile ("Verifying you are human"). Calls onToken with a one-use token, or "" when it expires.
// `reset` changes after a failed submit, so the widget runs again for a fresh token.
export function TurnstileBox({ siteKey, lang, onToken, reset }: { siteKey: string; lang: string; onToken: (t: string) => void; reset: number }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const cb = useRef(onToken);
  useEffect(() => void (cb.current = onToken));
  useEffect(() => {
    let gone = false;
    load().then(() => {
      if (gone || !box.current || !window.turnstile) return;
      const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
      id.current = window.turnstile.render(box.current, {
        sitekey: siteKey,
        language: lang,
        theme,
        size: "flexible",
        callback: (t: string) => cb.current(t),
        "expired-callback": () => cb.current(""),
        "error-callback": () => cb.current(""),
      });
    }, () => {});
    return () => {
      gone = true;
      if (id.current) window.turnstile?.remove(id.current);
    };
  }, [siteKey, lang]);
  useEffect(() => {
    if (reset && id.current) (cb.current(""), window.turnstile?.reset(id.current));
  }, [reset]);
  return <div ref={box} className="min-h-[65px]" />;
}
