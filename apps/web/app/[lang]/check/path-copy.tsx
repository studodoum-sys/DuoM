"use client";

import { CopyButton } from "@/app/code";

// Copies a config's path in the form the visitor's own "open file" window takes: Windows doesn't know ~.
export function PathCopy({ mac, win }: { mac: string; win: string }) {
  return <CopyButton text={() => (/Windows/.test(navigator.userAgent) ? win.replace(/^~\//, "%USERPROFILE%/").replaceAll("/", "\\") : mac)} />;
}
