import type { Dict } from "@/lib/i18n";
import { Icon } from "./material-icon";

// Made by the product's own company. Not in server-card.tsx: that file is client code, and pages would send it the whole dictionary.
export function Official({ t, className = "" }: { t: Dict; className?: string }) {
  return (
    <span title={t.card.officialTip} className={`flex shrink-0 items-center gap-0.5 font-medium ${className}`}>
      <Icon name="verified" size={14} className="text-fg" />
      {t.card.official}
    </span>
  );
}
