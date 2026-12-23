"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useI18n } from "@/app/i18n";
import { unwatch, watchEnabled, watchServers } from "@/app/watch-actions";
import { fmt } from "@/lib/i18n/config";

const signIn = (back: string) => `/sign-in?next=${encodeURIComponent(back)}`;

// Under the /check results: watch every watchable server of the pasted config at once. Not signed in: sign in, and
// come back to /check?watch=<names>, which watches them (WatchFromUrl).
export function WatchAll({ names }: { names: string[] }) {
  const { t, lang } = useI18n();
  const w = t.watch;
  const router = useRouter();
  const [on, setOn] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const [busy, start] = useTransition();
  useEffect(() => void watchEnabled().then(setOn), []);
  if (!on) return null;
  if (!names.length) return <p className="mt-3 text-[13px] leading-5 text-muted">{w.none}</p>;
  if (done !== null) return <p className="mt-3 text-[14px] leading-6">{fmt(w.started, { n: done })}</p>;
  return (
    <div className="mt-4">
      <button
        disabled={busy}
        onClick={() =>
          start(async () => {
            const r = await watchServers(names, lang);
            if ("error" in r) return r.error === "signIn" ? router.push(signIn(`/check?watch=${encodeURIComponent(names.join(","))}`)) : undefined;
            setDone(names.length);
          })
        }
        className="press btn btn-soft"
      >
        {fmt(w.all, { n: names.length })}
      </button>
      <p className="mt-2 text-[13px] leading-5 text-muted">{w.allNote}</p>
    </div>
  );
}

// Back from sign-in on /check?watch=a,b: watch them, say so, and drop the names from the address.
export function WatchFromUrl() {
  const { t, lang } = useI18n();
  const [n, setN] = useState<number | null>(null);
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const names = new URLSearchParams(location.search).get("watch")?.split(",").filter(Boolean) ?? [];
    if (!names.length) return;
    void watchServers(names, lang).then((r) => {
      history.replaceState(null, "", location.pathname);
      if (!("error" in r)) setN(names.length);
    });
  }, [lang]);
  return n === null ? null : <p className="mb-6 text-[14px] leading-6">{fmt(t.watch.started, { n })}</p>;
}

// On a server page. Not signed in: sign in, and come back to ?watch=1, which watches it (pressing twice would be missed).
export function WatchToggle({ name, watching, signedIn }: { name: string; watching: boolean; signedIn: boolean }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [on, setOn] = useState(watching);
  const [busy, start] = useTransition();
  useEffect(() => {
    if (new URLSearchParams(location.search).get("watch") !== "1") return;
    history.replaceState(null, "", location.pathname);
    if (signedIn) void watchServers([name], lang).then((r) => "error" in r || setOn(true));
  }, [signedIn, name, lang]);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1 text-[14px] text-muted">
      <p className="text-pretty">{t.watch.hint}</p>
    <button
      disabled={busy}
      aria-pressed={on}
      onClick={() =>
        start(async () => {
          if (!signedIn) return router.push(signIn(`/servers/${name}?watch=1`));
          if (on) await unwatch(name);
          else if ("error" in (await watchServers([name], lang))) return;
          setOn(!on);
        })
      }
      className="press btn btn-soft"
    >
      {on ? t.watch.watching : t.watch.button}
    </button>
    </div>
  );
}

// Settings: take one server off the list.
export function RemoveWatch({ name }: { name: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <button disabled={busy} onClick={() => start(async () => (await unwatch(name), router.refresh()))} className="text-[13px] text-muted underline underline-offset-2 hover:text-fg">
      {t.watch.remove}
    </button>
  );
}
