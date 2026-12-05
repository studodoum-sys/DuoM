"use client";

import { useSyncExternalStore } from "react";
import { CLIENTS, isClient } from "@/lib/install-config";

// "My tool": the client the person installs into. Kept in localStorage so every page (list, card, detail) agrees,
// and mirrored into the list URL (?client=) so a shared link opens with the same tool.
const KEY = "duom.client";
const EVENT = "duom-client";

const subscribe = (cb: () => void) => {
  addEventListener("storage", cb);
  addEventListener(EVENT, cb);
  return () => {
    removeEventListener("storage", cb);
    removeEventListener(EVENT, cb);
  };
};

export function useClient(): string {
  const saved = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => null);
  return saved && isClient(saved) ? saved : CLIENTS[0].id;
}

export function setClient(id: string) {
  if (!isClient(id)) return;
  localStorage.setItem(KEY, id);
  dispatchEvent(new Event(EVENT));
}
