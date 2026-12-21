import { CopyButton } from "@/app/code";

// No version here: npx keeps running a saved copy that fits "@1.4", but asks npm for the newest when none is named.
export const AUDIT = "npx @duom/cli audit";

// The one command DuoM asks people to try first, set like the terminal lines in the home page's demo: large, no box.
export function AuditCommand({ text, className = "", children }: { text: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={`space-y-1 ${className}`}>
      <div className="flex flex-wrap items-center gap-x-3">
        <code className="font-mono text-[17px] font-medium leading-9 sm:text-[22px]"><span aria-hidden className="select-none text-muted">$ </span>{AUDIT}</code>
        <CopyButton text={AUDIT} />
      </div>
      <p className="text-pretty text-[14px] leading-relaxed text-muted">{text}{children}</p>
    </div>
  );
}
