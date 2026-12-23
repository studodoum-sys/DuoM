import type { ReactNode } from "react";

// One setting on one line: its name, what it is now, and the way to change it. `below` opens under the line.
export function Row({ label, hint, action, below, children }: { label: string; hint?: string; action?: ReactNode; below?: ReactNode; children?: ReactNode }) {
  return (
    <li className="py-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1.5 sm:grid-cols-[170px_minmax(0,1fr)_auto]">
        <p className="col-span-2 self-start text-[14px] leading-6 text-muted sm:col-span-1 sm:text-[15px]">{label}</p>
        <div className={`min-w-0 text-[16px] leading-6 ${action ? "" : "col-span-2"}`}>
          {children}
          {hint && <p className={`text-pretty text-[14px] text-muted ${children ? "mt-0.5" : ""}`}>{hint}</p>}
        </div>
        {action && <div className="self-start leading-6">{action}</div>}
      </div>
      {below && (
        <div className="moves open-down sm:pl-[194px]">
          <div>{below}</div>
        </div>
      )}
    </li>
  );
}

// The plain text button at the end of a line.
export const act = "press text-[15px] font-medium underline decoration-line underline-offset-4 hover:decoration-fg disabled:opacity-50";
