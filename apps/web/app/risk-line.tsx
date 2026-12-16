import { Icon } from "./material-icon";
import { SignalBadge } from "./server-card";

// Phones only: the risk result above the install panel, linking to the full list under it.
export function RiskLine({ label, ...badge }: { label: string } & React.ComponentProps<typeof SignalBadge>) {
  return (
    <a href="#risk" className="press mb-6 flex h-12 items-center gap-2 rounded-btn bg-surface px-4 text-[14px] md:hidden">
      <span className="flex-1 font-medium">{label}</span>
      <SignalBadge {...badge} />
      <Icon name="expandMore" size={18} className="text-muted" />
    </a>
  );
}
