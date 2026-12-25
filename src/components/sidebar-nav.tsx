"use client";

import Link from "next/link";
import {
  Calculator,
  ChevronDown,
  ChevronRight,
  ListChecks,
  Settings,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { formatCountdown } from "@/lib/formatters";
import type { ActiveFocusDTO } from "@/lib/ws-hub";

interface SubNavItem {
  href: string;
  label: string;
}

interface NavItem {
  id?: string;
  href: string;
  label: string;
  icon: LucideIcon;
  basePath?: string;
  children?: SubNavItem[];
}

interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "discipline",
    label: "Disiplin",
    items: [
      {
        id: "discipline-menu",
        href: "/",
        label: "Disiplin",
        icon: ListChecks,
        children: [
          { href: "/", label: "Tugas Harian" },
          { href: "/quests", label: "Kelola" },
          { href: "/dashboard", label: "Statistik" },
        ],
      },
    ],
  },
  {
    id: "finance",
    label: "Keuangan",
    items: [
      {
        id: "finance-menu",
        href: "/finance",
        basePath: "/finance",
        label: "Keuangan",
        icon: Wallet,
        children: [
          { href: "/finance", label: "Ringkasan" },
          { href: "/finance/wallets", label: "Dompet" },
          { href: "/finance/transactions", label: "Transaksi" },
          { href: "/finance/debts", label: "Utang" },
          { href: "/finance/categories", label: "Kategori" },
          { href: "/finance/reports", label: "Laporan" },
        ],
      },
    ],
  },
  {
    id: "practice",
    label: "Latihan",
    items: [
      {
        id: "math-menu",
        href: "/math",
        basePath: "/math",
        label: "Matematika",
        icon: Calculator,
        children: [
          { href: "/math", label: "Pilih Latihan" },
          { href: "/math/history", label: "Riwayat" },
        ],
      },
    ],
  },
  {
    id: "system",
    label: "Sistem",
    items: [{ href: "/settings", label: "Pengaturan", icon: Settings }],
  },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (
    item.basePath &&
    (pathname === item.basePath || pathname.startsWith(`${item.basePath}/`))
  ) {
    return true;
  }
  return Boolean(item.children?.some((sub) => sub.href === pathname));
}

export function BrandMark({ showLabel = true }: { showLabel?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2.5"
          y="2.5"
          width="19"
          height="19"
          rx="5"
          stroke="#ffffff"
          strokeWidth="2"
        />
        <path
          d="M7.5 12.5L10.5 15.5L16.5 9"
          stroke="#c6f24e"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showLabel && (
        <span className="text-sm font-semibold tracking-tight text-[var(--text)]">
          QuestLog
        </span>
      )}
    </Link>
  );
}

export function SidebarNavContent({
  pathname,
  collapsed,
  expandedMenus,
  onToggleMenu,
  miniRemaining,
  activeFocus,
  activeDate,
  currentStreak,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  expandedMenus: Record<string, boolean>;
  onToggleMenu: (id: string) => void;
  miniRemaining: number;
  activeFocus: ActiveFocusDTO | null;
  activeDate: string | undefined;
  currentStreak: number;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between">
      <nav aria-label="Menu utama" className="space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-xs font-medium text-[var(--faint)]">
                {group.label}
              </div>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;

                if (item.children && item.children.length > 0) {
                  const menuId = item.id ?? item.href;
                  const inSection = isNavItemActive(item, pathname);

                  if (collapsed) {
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          title={item.label}
                          aria-label={item.label}
                          aria-current={inSection ? "page" : undefined}
                          className={`flex h-9 items-center justify-center rounded-lg px-0 text-sm font-medium transition-colors ${
                            inSection
                              ? "bg-[var(--surface)] text-[var(--text)]"
                              : "text-[var(--faint)] hover:text-[var(--muted)]"
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                        </Link>
                      </li>
                    );
                  }

                  const isExpanded = Boolean(expandedMenus[menuId] ?? inSection);
                  const submenuDomId = `submenu-${menuId}`;

                  return (
                    <li key={item.href}>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={submenuDomId}
                        onClick={() => onToggleMenu(menuId)}
                        className={`flex h-9 w-full items-center justify-between gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors ${
                          inSection
                            ? "text-[var(--text)]"
                            : "text-[var(--faint)] hover:text-[var(--muted)]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--faint)]" />
                        )}
                      </button>

                      <ul
                        id={submenuDomId}
                        hidden={!isExpanded}
                        className="mt-1 space-y-0.5 pl-6"
                      >
                        {item.children.map((sub) => {
                          const subActive = pathname === sub.href;
                          return (
                            <li key={sub.href}>
                              <Link
                                href={sub.href}
                                onClick={onNavigate}
                                aria-current={subActive ? "page" : undefined}
                                className={`flex h-8 items-center rounded-lg px-2.5 text-sm transition-colors ${
                                  subActive
                                    ? "bg-[var(--surface)] font-medium text-[var(--text)]"
                                    : "text-[var(--faint)] hover:text-[var(--muted)]"
                                }`}
                              >
                                <span className="truncate">{sub.label}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  );
                }

                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-9 items-center rounded-lg text-sm font-medium transition-colors ${
                        collapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
                      } ${
                        active
                          ? "bg-[var(--surface)] text-[var(--text)]"
                          : "text-[var(--faint)] hover:text-[var(--muted)]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-[var(--border)] pt-4 text-xs">
        {activeFocus && pathname !== "/" && (
          <Link
            href="/"
            onClick={onNavigate}
            title={
              collapsed
                ? `Fokus aktif: ${formatCountdown(miniRemaining)}`
                : undefined
            }
            className={`block rounded-lg bg-[var(--surface)] transition-colors hover:bg-[var(--raised)] ${
              collapsed ? "px-1 py-2 text-center" : "px-2.5 py-2"
            }`}
          >
            {collapsed ? (
              <span className="num font-medium text-[var(--accent)]">
                {formatCountdown(miniRemaining)}
              </span>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--muted)]">Fokus aktif</span>
                  <span className="num font-medium text-[var(--accent)]">
                    {formatCountdown(miniRemaining)}
                  </span>
                </div>
                {activeFocus.label && (
                  <p className="mt-0.5 truncate text-[var(--faint)]">
                    {activeFocus.label}
                  </p>
                )}
              </>
            )}
          </Link>
        )}

        <div
          className={`flex items-center text-[var(--faint)] ${
            collapsed ? "justify-center" : "justify-between px-1"
          }`}
        >
          {!collapsed && <span className="num">{activeDate ?? "—"}</span>}
          <span
            className="num font-medium text-[var(--text)]"
            title={collapsed ? `${currentStreak} hr beruntun` : undefined}
          >
            {collapsed ? `${currentStreak} hr` : `${currentStreak} hr beruntun`}
          </span>
        </div>
      </div>
    </div>
  );
}
