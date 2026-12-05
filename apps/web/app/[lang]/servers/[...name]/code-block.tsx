"use client";

import { type ComponentProps, useRef } from "react";
import { CopyButton } from "@/app/code";

// README code block with a Copy button; copies the block's text as rendered.
export function CodeBlock(props: ComponentProps<"pre">) {
  const ref = useRef<HTMLPreElement>(null);
  return (
    <div className="relative">
      <pre ref={ref} {...props} />
      <span className="absolute right-1.5 top-1.5 rounded-md bg-surface">
        <CopyButton text={() => (ref.current?.textContent ?? "").replace(/\n$/, "")} target={ref} />
      </span>
    </div>
  );
}
