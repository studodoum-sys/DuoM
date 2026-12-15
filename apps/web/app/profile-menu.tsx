"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { LanguageSelect, useI18n } from "./i18n";
import { ThemePicker } from "./theme";
import { Icon as MIcon } from "@/app/material-icon";

export function Avatar({ name, image, size = 32 }: { name: string; image?: string | null; size?: number }) {
  if (image)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" width={size} height={size} referrerPolicy="no-referrer" className="rounded-full" />;
  return (
    <span style={{ width: size, height: size, fontSize: size * 0.42 }} className="flex items-center justify-center rounded-full bg-surface font-semibold text-fg">
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

// Menu row icons (Material Symbols).
const ICONS = { add: "add", settings: "settings", key: "key", admin: "adminPanelSettings", signout: "logout" } as const;
const Icon = ({ name }: { name: keyof typeof ICONS }) => <MIcon name={ICONS[name]} size={18} />;

// The account button in the header: the user's picture, opening a menu with settings, keys, theme and sign out.
export function ProfileMenu({ name, email, image, admin, maker = false }: { name: string; email: string; image?: string | null; admin: boolean; maker?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const row = "press flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px]";
  const item = `${row} text-fg hover:bg-surface`;
  const close = () => setOpen(false);

  return (
    <div ref={box} className="relative">
      <button
        data-tour="account"
        aria-label={t.menu.account}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`press flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2 transition-colors hover:border-muted hover:bg-surface ${open ? "border-muted bg-surface" : "border-line"}`}
      >
        <Avatar name={name || email} image={image} size={28} />
        <MIcon name="expandMore" size={18} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="menu" className="fade-in absolute right-0 top-11 z-50 w-64 space-y-1 rounded-card border border-line bg-bg p-1.5 shadow-xl shadow-black/20">
          <div className="flex items-center gap-3 px-3 py-2">
            <Avatar name={name || email} image={image} size={36} />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate text-[14px] font-medium">
                {name || email}
                {maker && <span className="shrink-0 rounded-full border border-accent/50 px-1.5 text-[11px] font-medium leading-4 text-accent">{t.menu.maker}</span>}
              </p>
              <p className="truncate text-[12px] text-muted">{email}</p>
            </div>
          </div>
          <hr className="border-line" />
          <Link role="menuitem" href="/account" onClick={close} className={item}>
            <Icon name="settings" />
            {t.menu.settings}
          </Link>
          <Link role="menuitem" href="/account/keys" onClick={close} className={item}>
            <Icon name="key" />
            {t.menu.apiKeys}
          </Link>
          <Link role="menuitem" href="/submit" onClick={close} className={`${row} text-muted hover:bg-surface`}>
            <Icon name="add" />
            {t.submit.h1}
          </Link>
          {admin && (
            <Link role="menuitem" href="/admin" onClick={close} className={item}>
              <Icon name="admin" />
              {t.menu.admin}
            </Link>
          )}
          <hr className="border-line" />
          <div className="space-y-3 px-3 py-2">
            <div>
              <p className="mb-2 text-[12px] text-muted">{t.menu.theme}</p>
              <ThemePicker />
            </div>
            <div>
              <p className="mb-2 text-[12px] text-muted">{t.menu.language}</p>
              <LanguageSelect className="w-full" />
            </div>
          </div>
          <hr className="border-line" />
          <button
            role="menuitem"
            className={`${row} w-full text-left text-sev-high hover:bg-sev-high/10`}
            onClick={async () => {
              await authClient.signOut();
              close();
              router.push("/");
              router.refresh();
            }}
          >
            <Icon name="signout" />
            {t.menu.signOut}
          </button>
        </div>
      )}
    </div>
  );
}
