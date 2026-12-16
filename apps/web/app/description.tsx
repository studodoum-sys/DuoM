import type { Dict } from "@/lib/i18n";

// The item's description, machine-translated when a translation exists, with the registry text one click away.
export function Description({ s, t }: { s: { description: string; original?: string }; t: Dict }) {
  return (
    <div className="max-w-3xl space-y-1">
      <p className="text-pretty text-[17px] leading-relaxed">{s.description}</p>
      {s.original && (
        <details className="text-[12px] text-muted">
          <summary className="cursor-pointer select-none hover:text-fg">{t.item.machineTranslated}</summary>
          <p className="mt-1 text-[14px]">{s.original}</p>
        </details>
      )}
    </div>
  );
}
