"use client";

import type { ReactNode } from "react";
import { CLAUDE_APP, suggestClient } from "@/app/client-pref";

// Someone who opens a connector from this page uses the Claude app, so its page starts with those steps, unless they chose a tool before.
export function ForApp({ children }: { children: ReactNode }) {
  return <div onClick={(e) => e.target instanceof Element && e.target.closest('a[href*="/servers/"]') && suggestClient(CLAUDE_APP)}>{children}</div>;
}
