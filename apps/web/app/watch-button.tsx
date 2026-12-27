"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useI18n } from "@/app/i18n";
import { unwatch, watchEnabled, watchServers } from "@/app/watch-actions";
import { fmt } from "@/lib/i18n/config";

const line = "basis-full sm:order-last text-pretty text-[13px] leading-5";
const signIn = (back: string) => `/sign-in?next=${encodeURIComponent(back)}`;

const Started = ({ n, className }: { n: number; className: string }) => {
  const { t } = useI18n();
  return (
    <p className={className}>
      {fmt(t.watch.started, { n })}{" "}
      <Link href="/account/servers" className="underline underline-offset-2">
        {t.mine.h1}
      </Link>
    </p>
  );
};

// Under the /check results: watch every watchable server of the pasted config at once. Not signed in: sign in, and
// come back to /check?watch=<names>, which watches them (WatchFromUrl). Its line sits under the row of buttons (desk.tsx); on phones, where each button has its own row, right under this one.
export function WatchAll({ names }: { names: string[] }) {
  const { t, lang } = useI18n();
  const w = t.watch;
  const router = useRouter();
  const [on, setOn] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const [busy, start] = useTransition();
  useEffect(() => void watchEnabled().then(setOn), []);
  if (!on) return null;
  if (!names.length) return <p className={`${line} text-muted`}>{w.none}</p>;
  if (done !== null) return <Started n={done} className={line} />;
  return (
    <>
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
      <p className={`${line} text-muted`}>{w.allNote}</p>
    </>
  );
}

// Back from sign-in on /check?watch=a,b: watch them, say so, and drop the names from the address.
export function WatchFromUrl() {
  const { lang } = useI18n();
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
  return n === null ? null : <Started n={n} className="mb-6 text-[14px] leading-6" />;
}

// On a server page. Not signed in: sign in, and come back to ?watch=1, which watches it (pressing twice would be missed).
// row: the server's title, in the list on /fixed, where every row has one; back there the address names the server.
export function WatchToggle({ name, watching, signedIn, row }: { name: string; watching: boolean; signedIn: boolean; row?: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [on, setOn] = useState(watching);
  const [busy, start] = useTransition();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (new URLSearchParams(location.search).get("watch") !== (row ? name : "1")) return;
    history.replaceState(null, "", location.pathname);
    if (row) {
      button.current?.closest("details")?.setAttribute("open", "");
      button.current?.scrollIntoView({ block: "center" });
    }
    if (signedIn) void watchServers([name], lang).then((r) => "error" in r || setOn(true));
  }, [signedIn, name, lang, row]);
  return (
    <button
      ref={button}
      disabled={busy}
      aria-label={row && `${row}: ${on ? t.watch.watching : t.watch.button}`}
      aria-pressed={on}
      onClick={() =>
        start(async () => {
          if (!signedIn) return router.push(signIn(row ? `/fixed?watch=${encodeURIComponent(name)}` : `/servers/${name}?watch=1`));
          if (on) await unwatch(name);
          else if ("error" in (await watchServers([name], lang))) return;
          setOn(!on);
        })
      }
      className={`press btn btn-soft ${row ? "btn-sm shrink-0" : ""}`}
    >
      {on ? t.watch.watching : row ? t.fixed.mail : t.watch.button}
    </button>
  );
}

// Settings: take one server off the list.
export function RemoveWatch({ name }: { name: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <button disabled={busy} onClick={() => start(async () => (await unwatch(name), router.refresh()))} className="shrink-0 whitespace-nowrap text-[13px] text-muted underline underline-offset-2 hover:text-fg">
      {t.watch.remove}
    </button>
  );
}
