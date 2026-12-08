"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { LanguageSelect, useI18n } from "./i18n";
import { ThemePicker } from "./theme";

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

// 16px line icons for the menu rows.
const ICONS = {
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  key: (
    <>
      <circle cx="7.5" cy="15.5" r="4.5" />
      <path d="m10.7 12.3 9.3-9.3M16 7l3 3M19 4l2 2" />
    </>
  ),
  admin: <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3z" />,
  signout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5M21 12H9" />
    </>
  ),
};
const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
    {ICONS[name]}
  </svg>
);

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
        <svg aria-hidden viewBox="0 0 16 16" className={`h-3.5 w-3.5 text-muted transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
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
