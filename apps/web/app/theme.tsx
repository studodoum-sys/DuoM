"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "./i18n";

export type Theme = "dark" | "light" | "system";
const THEMES: Theme[] = ["dark", "light", "system"];

// Keep in step with the head script in layout.tsx, which does the same before the first paint.
function apply(t: Theme) {
  const light = t === "light" || (t === "system" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
}

const subscribe = (cb: () => void) => {
  addEventListener("themechange", cb);
  return () => removeEventListener("themechange", cb);
};
const read = () => (localStorage.getItem("theme") as Theme | null) ?? "dark";

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);
  const set = (t: Theme) => {
    localStorage.setItem("theme", t);
    apply(t);
    dispatchEvent(new Event("themechange"));
  };
  return [theme, set] as const;
}

// Dark / Light / System, as a segmented control.
export function ThemePicker({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useTheme();
  const { t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t.menu.theme} className={`flex rounded-full border border-line p-0.5 ${className}`}>
      {THEMES.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={theme === id}
          onClick={() => setTheme(id)}
          className={`press flex-1 rounded-full px-3 py-1 text-[13px] ${theme === id ? "bg-surface text-fg" : "text-muted hover:text-fg"}`}
        >
          {t.theme[id]}
        </button>
      ))}
    </div>
  );
}
