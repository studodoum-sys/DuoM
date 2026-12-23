"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "./i18n";
import { Icon } from "./material-icon";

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

// The footer's one-click switch between light and dark (the menu's picker also offers System).
export function ThemeToggle() {
  const [theme, setTheme] = useTheme();
  const { t } = useI18n();
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const label = dark ? t.theme.toLight : t.theme.toDark;
  return (
    <button type="button" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={label} title={label} className="press grid size-9 place-items-center rounded-btn text-muted hover:bg-surface hover:text-fg">
      <Icon name={dark ? "lightMode" : "darkMode"} size={20} />
    </button>
  );
}

// Dark / Light / System, as a segmented control.
export function ThemePicker({ className = "", plain = false }: { className?: string; plain?: boolean }) {
  const [theme, setTheme] = useTheme();
  const { t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t.menu.theme} className={`flex ${plain ? "gap-5" : "rounded-btn bg-surface p-0.5"} ${className}`}>
      {THEMES.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={theme === id}
          onClick={() => setTheme(id)}
          className={`press whitespace-nowrap ${plain ? "text-[15px]" : "flex-1 rounded-sm px-2.5 py-1 text-[13px]"} ${theme === id ? (plain ? "font-medium underline underline-offset-4" : "bg-line text-fg") : "text-muted hover:text-fg"}`}
        >
          {t.theme[id]}
        </button>
      ))}
    </div>
  );
}
