import { CopyButton } from "@/app/code";

// No version here: npx keeps running a saved copy that fits "@1.4", but asks npm for the newest when none is named.
export const AUDIT = "npx @duom/cli audit";

// Closes "What was checked" on a server's page. The question first: a bare command here reads as this server's install command.
export function AuditCommand({ text }: { text: string }) {
  return (
    <div className="mt-5 space-y-1.5 text-[13px]">
      <p className="text-pretty leading-relaxed text-muted">{text}</p>
      <div className="flex flex-wrap items-center gap-x-3">
        <code className="font-mono font-medium"><span aria-hidden className="select-none text-muted">$ </span>{AUDIT}</code>
        <CopyButton text={AUDIT} />
      </div>
    </div>
  );
}
