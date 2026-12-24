"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, useCallback, useEffect, useRef, useState } from "react";
import { Flame, Menu, PanelLeftClose, PanelLeftOpen, Timer, X } from "lucide-react";
import { formatCountdown, getRemainingSeconds } from "@/lib/formatters";
import { FocusTimerBar, type FocusQuestOption } from "./focus-timer-bar";
import {
  BrandMark,
  NAV_GROUPS,
  SidebarNavContent,
  isNavItemActive,
} from "./sidebar-nav";
import { useWs } from "./ws-provider";

const SIDEBAR_COLLAPSED_KEY = "questlog:sidebar-collapsed";
const NAV_EXPANDED_KEY = "questlog:nav-expanded";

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
    const activeMenuIds = NAV_GROUPS.flatMap((group) => group.items)
      .filter((item) => item.children?.length && isNavItemActive(item, pathname))
      .map((item) => item.id ?? item.href);

    if (activeMenuIds.length === 0) return;
    setExpandedMenus((prev) => {
      if (activeMenuIds.every((id) => prev[id])) return prev;
      const next = { ...prev };
      for (const id of activeMenuIds) next[id] = true;
      return next;
    });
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
        aria-label="Menu samping"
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
            aria-label={collapsed ? "Buka menu samping" : "Lipat menu samping"}
            title={collapsed ? "Buka menu samping" : "Lipat menu samping"}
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
              aria-label="Buka menu navigasi"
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
              <Link
                href="/"
                className="num inline-flex items-center gap-1 font-medium text-[var(--accent)]"
              >
                <Timer aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{formatCountdown(miniRemaining)}</span>
              </Link>
            )}
            <span className="num inline-flex items-center gap-1 font-medium text-[var(--text)]">
              <Flame
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${
                  currentStreak > 0 ? "text-[var(--accent)]" : "text-[var(--faint)]"
                }`}
              />
              <span>{currentStreak} hr</span>
            </span>
          </div>
        </div>
      </header>

      {/* Mobile Slide-in Navigation Drawer */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Menu navigasi"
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
                aria-label="Tutup menu navigasi"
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
        <div className="mx-auto flex max-w-4xl flex-col gap-4 px-3.5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] pt-4 md:px-7 md:py-6">
          <Activity mode={pathname === "/" ? "visible" : "hidden"}>
            <FocusTimerBar quests={focusQuests} />
          </Activity>

          <main className="flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}
