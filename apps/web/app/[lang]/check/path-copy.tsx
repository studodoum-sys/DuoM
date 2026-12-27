"use client";

import { CopyButton } from "@/app/code";
import { pathOn, systemOf, type SystemPath } from "@/lib/system";

// Copies a config's path in the form the visitor's own "open file" window takes.
export function PathCopy({ path }: { path: SystemPath }) {
  return <CopyButton text={() => pathOn(path, systemOf(navigator.userAgent))} />;
}
