"use client";

import { useSyncExternalStore } from "react";
import { isClient } from "@/lib/install-config";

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

// Skills and most servers also go into the Claude app, by steps on their own pages. Rules and stacks do not, so there (and in commands) this choice reads as Claude Code.
export const CLAUDE_APP = "claude-app";
export const useClaudeApp = () => useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) === CLAUDE_APP, () => false);

export function useClient(): string {
  const saved = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => null);
  return saved && isClient(saved) ? saved : "claude-code";
}

// For a page meant for one tool: that tool, unless the person chose one before.
export const suggestClient = (id: string) => {
  if (!localStorage.getItem(KEY)) setClient(id);
};

export function setClient(id: string) {
  if (id !== CLAUDE_APP && !isClient(id)) return;
  localStorage.setItem(KEY, id);
  dispatchEvent(new Event(EVENT));
}
