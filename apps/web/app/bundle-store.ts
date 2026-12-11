"use client";

import { useSyncExternalStore } from "react";
import { BUNDLE_MAX, SAFE_NAME } from "@/lib/bundle";

// The bundle: items picked from cards and item pages, kept in this browser (no account, no server call)
// and installed with one CLI command from the tray. Title and risk level are stored with the name so the tray needs no lookup.
export type BundleItem = { name: string; title: string; type: string; level: string | null };

const KEY = "duom.bundle";
const EVENT = "duom-bundle";
const EMPTY: BundleItem[] = [];

const subscribe = (cb: () => void) => {
  addEventListener("storage", cb);
  addEventListener(EVENT, cb);
  return () => {
    removeEventListener("storage", cb);
    removeEventListener(EVENT, cb);
  };
};

// useSyncExternalStore needs the same array back while storage is unchanged.
let last: [string | null, BundleItem[]] = [null, EMPTY];
function read() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw === last[0]) return last[1];
  let items: BundleItem[] = EMPTY;
  try {
    const v = JSON.parse(raw ?? "[]");
    if (Array.isArray(v))
      items = v
        .filter((x) => x && typeof x.name === "string" && SAFE_NAME.test(x.name) && typeof x.title === "string" && typeof x.type === "string")
        .slice(0, BUNDLE_MAX);
  } catch {}
  last = [raw, items];
  return items;
}

export const useBundle = () => useSyncExternalStore(subscribe, read, () => EMPTY);

// False when the browser refuses to store it (private mode, storage full).
export function saveBundle(items: BundleItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, BUNDLE_MAX)));
  } catch {
    return false;
  }
  dispatchEvent(new Event(EVENT));
  return true;
}
