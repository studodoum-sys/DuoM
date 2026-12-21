import { CopyButton } from "@/app/code";

// No version here: npx keeps running a saved copy that fits "@1.4", but asks npm for the newest when none is named.
export const AUDIT = "npx @duom/cli audit";

// Beside a server's name, over the sidebar. The question first: a bare command here reads as this server's install command.
export function AuditCommand({ text }: { text: string }) {
  return (
    <div className="space-y-1">
      <p className="text-pretty text-[14px] leading-relaxed text-muted">{text}</p>
      <div className="flex flex-wrap items-center gap-x-3">
        <code className="font-mono text-[17px] font-medium leading-9"><span aria-hidden className="select-none text-muted">$ </span>{AUDIT}</code>
        <CopyButton text={AUDIT} />
      </div>
    </div>
  );
}
