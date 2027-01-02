"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useI18n } from "@/app/i18n";
import { unwatch, watchOffer, watchServers } from "@/app/watch-actions";
import { fmt } from "@/lib/i18n/config";
import { shortTitle } from "@/lib/watch";

// The picks someone pressed the button for before signing in. Gone when they leave the site to sign in (GitHub): a version
// stored earlier then stays until they press the button again.
let asked = "";
// The last answer, so the offer does not blink each time another server is chosen (app/taste-picker.tsx). Asked again all the same.
let lastOffer: Awaited<ReturnType<typeof watchOffer>> = "off";
const signIn = (back: string) => `/sign-in?next=${encodeURIComponent(back)}`;

const Started = ({ n, className }: { n: number; className?: string }) => {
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

// After the list of a /check result: watch every watchable server in it at once. Not signed in: sign in, and come back to
// /check?watch=<names>, which watches them (WatchFromUrl; the page may still hold this result: `on` is their number then).
// leftOut: the servers of the result that cannot be watched. Give it a key with the names in `servers`.
export function WatchAll({ servers, leftOut, on }: { servers: { name: string; title: string }[]; leftOut: string[]; on: number | null }) {
  const { t, lang } = useI18n();
  const w = t.watch;
  const router = useRouter();
  const [offer, setOffer] = useState(lastOffer);
  const [state, setState] = useState<number | "none" | "failed" | null>(null); // a number: that many are watched
  const [busy, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => void watchOffer().then((o) => setOffer((lastOffer = o)), () => {}), []);
  useEffect(() => {
    // The button that had it is gone; someone who went on to another field stays there.
    if ((typeof state === "number" || state === "none") && document.activeElement === document.body) box.current?.focus({ preventScroll: true });
  }, [state]);
  if (offer === "off") return null;
  const n = servers.length;
  const watched = typeof state === "number" ? state : on;
  return (
    <div ref={box} tabIndex={-1} aria-live="polite" className="border-t border-line py-7 outline-none!">
      {!n || state === "none" ? (
        <p className="text-pretty text-[13px] leading-5 text-muted">{w.none}</p>
      ) : watched ? (
        <Started n={watched} className="text-pretty text-[14px] leading-6" />
      ) : (
        <>
          <h3 className="text-balance text-[17px] font-semibold tracking-[-0.015em]">{n === 1 ? fmt(w.signInOne, { title: shortTitle(servers[0].title) }) : fmt(w.signInMany, { n })}</h3>
          <p className="mt-1 text-balance text-[14px] leading-relaxed text-muted">{offer === "signIn" ? w.signInSub : w.also}</p>
          <button
            disabled={busy}
            onClick={() =>
              start(async () => {
                const names = servers.map((s) => s.name);
                const r = await watchServers(names, lang).catch(() => null);
                if (r && "error" in r && r.error === "signIn") asked = names.join(",");
                if (r && "error" in r && r.error === "signIn") return router.push(signIn(`/check?watch=${encodeURIComponent(names.join(","))}`));
                setState(!r ? "failed" : "error" in r ? "none" : r.n);
              })
            }
            className="press btn btn-lg btn-main mt-4 max-sm:w-full"
          >
            {w.button}
          </button>
          {state === "failed" && <p className="mt-3 text-[13px] leading-5">{w.failed}</p>}
        </>
      )}
      {n > 0 && state !== "none" && leftOut.length > 0 && <p className="mt-3 text-pretty text-[13px] leading-5 text-muted">{fmt(w.leftOut, { names: leftOut.map(shortTitle).join(", ") })}</p>}
    </div>
  );
}

// Back from sign-in on /check?watch=a,b: watch them, say so, and drop the names from the address. No answer: the names
// stay there, for the button and for a reload. Next.js keeps the page someone left for the sign-in form and shows that one
// again, so this has to look at the address every time it is shown, not only the first time.
export function WatchFromUrl({ onDone }: { onDone: (names: string[], n: number) => void }) {
  const { t, lang } = useI18n();
  const [state, setState] = useState<number | "none" | "failed" | null>(null);
  const busy = useRef(false);
  const run = useCallback(() => {
    const names = new URLSearchParams(location.search).get("watch")?.split(",").filter(Boolean) ?? [];
    if (!names.length || busy.current) return;
    busy.current = true;
    void watchServers(names, lang, names.join(",") !== asked).catch(() => null).then((r) => {
      busy.current = false;
      if (!r) return setState("failed");
      asked = "";
      history.replaceState(null, "", location.pathname);
      setState("n" in r ? r.n : r.error === "none" ? "none" : null);
      if ("n" in r) onDone(names, r.n);
    });
  }, [lang, onDone]);
  useEffect(run, [run]);
  return (
    <div aria-live="polite" className="text-pretty text-[14px] leading-6 not-empty:mb-6">
      {typeof state === "number" && <Started n={state} />}
      {state === "none" && t.watch.none}
      {state === "failed" && (
        <>
          <p>{t.watch.failed}</p>
          <button onClick={run} className="press btn btn-soft btn-sm mt-3">
            {t.watch.button}
          </button>
        </>
      )}
    </div>
  );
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
    if (signedIn) void watchServers([name], lang).then((r) => "error" in r || setOn(true), () => {});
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
          // No answer: the button stays as it was (an error thrown in here would replace the whole page).
          const done = await (on ? unwatch(name).then(() => true) : watchServers([name], lang).then((r) => "n" in r)).catch(() => false);
          if (done) setOn(!on);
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
    <button disabled={busy} onClick={() => start(async () => (await unwatch(name).catch(() => {}), router.refresh()))} className="shrink-0 whitespace-nowrap text-[13px] text-muted underline underline-offset-2 hover:text-fg">
      {t.watch.remove}
    </button>
  );
}
