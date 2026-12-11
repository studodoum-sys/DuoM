"use client";

import { useSyncExternalStore } from "react";
import { BUNDLE_MAX } from "@/lib/bundle";

// "My bundle": item names picked across pages, kept in localStorage (no account needed) and installed with one CLI command.
const KEY = "duom.bundle";
const EVENT = "duom-bundle";
const EMPTY: string[] = [];

const subscribe = (cb: () => void) => {
  addEventListener("storage", cb);
  addEventListener(EVENT, cb);
  return () => {
    removeEventListener("storage", cb);
    removeEventListener(EVENT, cb);
  };
};

// useSyncExternalStore needs the same array back while storage is unchanged.
let last: [string | null, string[]] = [null, EMPTY];
function read() {
  const raw = localStorage.getItem(KEY);
  if (raw === last[0]) return last[1];
  let names: string[] = EMPTY;
  try {
    const v = JSON.parse(raw ?? "[]");
    if (Array.isArray(v)) names = v.filter((x) => typeof x === "string").slice(0, BUNDLE_MAX);
  } catch {}
  last = [raw, names];
  return names;
}

export const useBundle = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export function setBundle(names: string[]) {
  localStorage.setItem(KEY, JSON.stringify([...new Set(names)].slice(0, BUNDLE_MAX)));
  dispatchEvent(new Event(EVENT));
}

// Slashes and commas stay readable in the link; everything else is escaped.
export const bundleHref = (names: string[]) =>
  names.length ? `/bundle?items=${names.map((n) => encodeURIComponent(n).replace(/%2F/gi, "/")).join(",")}` : "/bundle";
