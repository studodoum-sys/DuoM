"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { avatarUrl } from "@/lib/format";
import { useI18n } from "./i18n";
import { ThemePicker } from "./theme";
import { useMenu } from "./use-menu";
import { Icon as MIcon } from "@/app/material-icon";
import { NameMark } from "./name-mark";

export function Avatar({ name, image, size = 32 }: { name: string; image?: string | null; size?: number }) {
  const src = avatarUrl(image);
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} referrerPolicy="no-referrer" className="rounded-full" />;
  return (
    <span style={{ width: size, height: size, fontSize: size * 0.42 }} className="flex items-center justify-center rounded-full bg-surface font-semibold text-fg">
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

// Menu row icons (Material Symbols).
const ICONS = { add: "add", mine: "visibility", settings: "settings", key: "key", admin: "adminPanelSettings", signout: "logout" } as const;
const Icon = ({ name }: { name: keyof typeof ICONS }) => <MIcon name={ICONS[name]} size={18} />;

// The account button in the header: the user's picture, opening a menu with settings, keys, theme and sign out.
export function ProfileMenu({ name, email, image, admin, maker = false, beta = false, reviewer = false }: { name: string; email: string; image?: string | null; admin: boolean; maker?: boolean; beta?: boolean; reviewer?: boolean }) {
  const { open, setOpen, box } = useMenu();
  const router = useRouter();
  const { t } = useI18n();

  const row = "press flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px]";
  const item = `${row} text-muted hover:bg-surface hover:text-fg`;
  const close = () => setOpen(false);

  return (
    <div ref={box} className="relative">
      <button
        data-tour="account"
        aria-label={t.menu.account}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`press flex rounded-full ring-line transition-shadow hover:ring-4 ${open ? "ring-4" : ""}`}
      >
        <Avatar name={name || email} image={image} size={32} />
      </button>
      {open && (
        <div role="menu" className="fade-in absolute right-0 top-11 z-50 w-72 space-y-1 rounded-card border border-line bg-bg p-1.5 shadow-xl shadow-black/20">
          <div className="flex items-center gap-3 px-3 py-2">
            <Avatar name={name || email} image={image} size={36} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[14px] font-medium">
                <span className="truncate">{name || email}</span>
                {admin && <NameMark kind="admin" label={t.nav.adminHint} />}
                {beta && !admin && <NameMark kind="beta" label={t.nav.betaUserHint} />}
                {reviewer && !admin && <NameMark kind="reviewer" label={t.nav.reviewerHint} />}
                {maker && <span className="shrink-0 text-[12px] font-normal text-muted">{t.menu.maker}</span>}
              </div>
              {name && <p className="truncate text-[12px] text-muted">{email}</p>}
              {beta && !admin && <p className="text-[12px] text-muted">{t.nav.betaUser}</p>}
            </div>
          </div>
          <hr className="border-line" />
          <Link role="menuitem" href="/account/servers" onClick={close} className={item}>
            <Icon name="mine" />
            {t.mine.h1}
          </Link>
          <Link role="menuitem" href="/account" onClick={close} className={item}>
            <Icon name="settings" />
            {t.menu.settings}
          </Link>
          <Link role="menuitem" href="/account/keys" onClick={close} className={item}>
            <Icon name="key" />
            {t.menu.apiKeys}
          </Link>
          <Link role="menuitem" href="/submit" onClick={close} className={item}>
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
          {/* Label on the left, choice on the right, like the rows above: no outlined boxes inside the menu. */}
          <div className="flex h-12 items-center justify-between gap-3 pl-3 pr-1.5 text-[14px] text-muted">
            {t.menu.theme}
            <ThemePicker />
          </div>
          <hr className="border-line" />
          <button
            role="menuitem"
            className={`${item} w-full text-left`}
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
