"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  ListChecks,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlusSquare,
  Settings,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { formatCountdown, getRemainingSeconds } from "@/lib/formatters";
import { FocusTimerBar, type FocusQuestOption } from "./focus-timer-bar";
import { useWs } from "./ws-provider";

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

const NAV_GROUPS: NavGroup[] = [
  {
    id: "discipline",
    label: "Discipline",
    items: [
      { href: "/", label: "Quests", icon: ListChecks },
      { href: "/quests", label: "Manage", icon: PlusSquare },
      { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
    ],
  },
  {
    id: "finance",
    label: "Finance",
    items: [
      {
        id: "finance-menu",
        href: "/finance",
        basePath: "/finance",
        label: "Finance",
        icon: Wallet,
        children: [
          { href: "/finance", label: "Overview" },
          { href: "/finance/wallets", label: "Wallets" },
          { href: "/finance/transactions", label: "Transactions" },
          { href: "/finance/debts", label: "Debts" },
          { href: "/finance/categories", label: "Categories" },
          { href: "/finance/reports", label: "Reports" },
          { href: "/finance/lifetime", label: "Life-Time" },
        ],
      },
    ],
  },
  {
    id: "system",
    label: "System",
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
];

const SIDEBAR_COLLAPSED_KEY = "questlog:sidebar-collapsed";
const NAV_EXPANDED_KEY = "questlog:nav-expanded";

function BrandMark({ showLabel = true }: { showLabel?: boolean }) {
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

function SidebarNavContent({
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
  activeFocus: ReturnType<typeof useWs>["activeFocus"];
  activeDate: string | undefined;
  currentStreak: number;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between">
      <nav aria-label="Main" className="space-y-5">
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
                  const inSection = item.basePath
                    ? pathname === item.basePath ||
                      pathname.startsWith(`${item.basePath}/`)
                    : false;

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
                      {!collapsed && <span className="truncate">{item.label}</span>}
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
                ? `Focus active: ${formatCountdown(miniRemaining)}`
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
                  <span className="text-[var(--muted)]">Focus active</span>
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
            title={collapsed ? `${currentStreak}d streak` : undefined}
          >
            {collapsed ? `${currentStreak}d` : `${currentStreak}d streak`}
          </span>
        </div>
      </div>
    </div>
  );
}

export function HudShell({
  focusQuests,
  children,
}: {
  focusQuests: FocusQuestOption[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { activeFocus, todaySummary, clockOffsetMs } = useWs();
  const [miniRemaining, setMiniRemaining] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const drawerOpenRef = useRef(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true") {
        setCollapsed(true);
      }
      const rawExpanded = localStorage.getItem(NAV_EXPANDED_KEY);
      if (rawExpanded) {
        setExpandedMenus(JSON.parse(rawExpanded) as Record<string, boolean>);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    if (pathname === "/finance" || pathname.startsWith("/finance/")) {
      setExpandedMenus((prev) =>
        prev["finance-menu"] ? prev : { ...prev, "finance-menu": true }
      );
    }
  }, [pathname]);

  const toggleMenu = (id: string) => {
    setExpandedMenus((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(NAV_EXPANDED_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (!activeFocus || pathname === "/") {
      setMiniRemaining(0);
      return;
    }

    const update = () => {
      setMiniRemaining(getRemainingSeconds(activeFocus.endsAt, clockOffsetMs));
    };

    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [activeFocus, clockOffsetMs, pathname]);

  const closeDrawer = useCallback(() => {
    const dialog = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!dialog?.open || !scroller) return;
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
  }, []);

  const openDrawer = useCallback(async () => {
    const dialog = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller || dialog.open) return;

    dialog.showModal();
    if (!CSS.supports("scroll-initial-target", "nearest")) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))
      );
    }
    scroller.scrollTo({ left: 0, behavior: "auto" });
  }, []);

  // Track drawer visibility via IntersectionObserver so swipe, Esc, and button close converge.
  useEffect(() => {
    const dialog = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const threshold = Math.max(0.001, 1 / Math.max(1, window.innerWidth));
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < threshold && dialog.open) {
          dialog.close();
          drawerOpenRef.current = false;
          setDrawerOpen(false);
        } else if (entry.intersectionRatio >= 0.99) {
          drawerOpenRef.current = true;
          setDrawerOpen(true);
        }
      },
      { root: dialog, threshold: [threshold, 0.99] }
    );
    observer.observe(sheet);

    const supportsScrollTimeline = CSS.supports("animation-timeline: scroll()");
    const onScroll = () => {
      const width = sheet.offsetWidth || 1;
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
      dialog.style.setProperty("--drawer-backdrop", String(ratio));
    };
    if (!supportsScrollTimeline) {
      scroller.addEventListener("scroll", onScroll, { passive: true });
    }

    const onCancel = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
        closeDrawer();
      }
    };
    const onClose = () => {
      drawerOpenRef.current = false;
      setDrawerOpen(false);
    };

    dialog.addEventListener("cancel", onCancel);
    dialog.addEventListener("close", onClose);

    return () => {
      observer.disconnect();
      if (!supportsScrollTimeline) {
        scroller.removeEventListener("scroll", onScroll);
      }
      dialog.removeEventListener("cancel", onCancel);
      dialog.removeEventListener("close", onClose);
    };
  }, [closeDrawer]);

  // Close drawer automatically when resizing into desktop layout.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches && drawerRef.current?.open) {
        drawerRef.current.close();
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const currentStreak = todaySummary?.currentStreak ?? 0;

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] md:flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Sidebar"
        className={`hidden md:sticky md:top-0 md:flex md:h-screen md:shrink-0 md:flex-col md:border-r md:border-[var(--border)] md:bg-[var(--ground)] md:py-5 md:transition-[width] md:duration-200 motion-reduce:md:transition-none ${
          collapsed ? "md:w-16 md:px-2" : "md:w-56 md:px-4"
        }`}
      >
        <div
          className={`mb-6 flex items-center ${
            collapsed ? "flex-col gap-3" : "justify-between px-1"
          }`}
        >
          <BrandMark showLabel={!collapsed} />
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--faint)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--text)]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <SidebarNavContent
          pathname={pathname}
          collapsed={collapsed}
          expandedMenus={expandedMenus}
          onToggleMenu={toggleMenu}
          miniRemaining={miniRemaining}
          activeFocus={activeFocus}
          activeDate={todaySummary?.activeDate}
          currentStreak={currentStreak}
        />
      </aside>

      {/* Mobile Compact Header with Drawer Trigger */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--ground)] md:hidden">
        <div className="flex h-12 items-center justify-between px-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void openDrawer()}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--text)]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandMark />
          </div>

          <div className="flex items-center gap-3 pr-1 text-xs">
            {activeFocus && pathname !== "/" && (
              <Link href="/" className="num font-medium text-[var(--accent)]">
                {formatCountdown(miniRemaining)}
              </Link>
            )}
            <span className="num font-medium text-[var(--text)]">
              {currentStreak}d streak
            </span>
          </div>
        </div>
      </header>

      {/* Mobile Slide-in Navigation Drawer */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Navigation menu"
        className="nav-drawer md:hidden"
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            closeDrawer();
          }
        }}
      >
        <div ref={scrollerRef} className="nav-drawer-scroller">
          <div ref={sheetRef} className="nav-drawer-sheet gap-6 px-4 py-4">
            <div className="flex items-center justify-between px-1">
              <BrandMark />
              <button
                type="button"
                autoFocus
                onClick={closeDrawer}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--faint)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <SidebarNavContent
              pathname={pathname}
              collapsed={false}
              expandedMenus={expandedMenus}
              onToggleMenu={toggleMenu}
              miniRemaining={miniRemaining}
              activeFocus={activeFocus}
              activeDate={todaySummary?.activeDate}
              currentStreak={currentStreak}
              onNavigate={() => {
                if (drawerOpenRef.current) closeDrawer();
              }}
            />
          </div>
        </div>
      </dialog>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        <div className="mx-auto flex max-w-4xl flex-col gap-5 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-5 md:px-8 md:py-7">
          <Activity mode={pathname === "/" ? "visible" : "hidden"}>
            <FocusTimerBar quests={focusQuests} />
          </Activity>

          <main className="flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}
