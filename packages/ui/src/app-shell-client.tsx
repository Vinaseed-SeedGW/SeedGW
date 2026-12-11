'use client';

import { ChevronDown, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { activeNavHref } from '@seedgw/contracts/access';
import { SkipLink } from './skip-link';
import { useDismissable } from './use-dismissable';

// 10/12/2026: menu chuyển từ cột trái lên thanh trên cùng. Dưới 1024 px menu chính thành ngăn kéo mở bằng nút
// ba gạch; menu tên người dùng và menu Quản trị hệ thống thả xuống ở mọi cỡ màn hình.

type ShellContextValue = {
  state: { drawerOpen: boolean };
  actions: { toggleDrawer: () => void; closeDrawer: () => void };
  meta: { navHrefs: readonly string[] };
};

const ShellContext = createContext<ShellContextValue | null>(null);

function useShell(): ShellContextValue {
  const value = use(ShellContext);
  if (!value) throw new Error('Component nay phai nam trong AppShell.Root.');
  return value;
}

const NO_HREFS: readonly string[] = [];

/** Các trang của menu thả xuống đang mở, để chỉ dòng khớp dài nhất được đánh dấu. */
const DropdownHrefsContext = createContext<readonly string[]>(NO_HREFS);

export function ShellRoot({
  navHrefs = NO_HREFS,
  children,
}: {
  /** Mọi đường dẫn trên menu chính, để chỉ mục khớp dài nhất được đánh dấu đang mở. */
  navHrefs?: readonly string[];
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  // Chuyển trang thì đóng ngăn kéo.
  useEffect(() => setDrawerOpen(false), [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [drawerOpen]);

  const value = useMemo<ShellContextValue>(
    () => ({
      state: { drawerOpen },
      actions: {
        toggleDrawer: () => setDrawerOpen((open) => !open),
        closeDrawer: () => setDrawerOpen(false),
      },
      meta: { navHrefs },
    }),
    [drawerOpen, navHrefs],
  );

  return (
    <ShellContext value={value}>
      <div className="app-shell" data-drawer={drawerOpen ? 'open' : 'closed'}>
        <SkipLink />
        {children}
        <button
          type="button"
          className="app-drawer-backdrop"
          aria-label="Đóng menu"
          tabIndex={-1}
          onClick={value.actions.closeDrawer}
        />
      </div>
    </ShellContext>
  );
}

export function ShellMenuButton() {
  const { state, actions } = useShell();
  const Icon = state.drawerOpen ? X : Menu;
  return (
    <button
      type="button"
      className="app-menu-button"
      aria-label={state.drawerOpen ? 'Đóng menu' : 'Mở menu'}
      aria-expanded={state.drawerOpen}
      aria-controls="app-topnav"
      onClick={actions.toggleDrawer}
    >
      <Icon size={24} aria-hidden />
    </button>
  );
}

function CountBadge({ count, className = '' }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span className={`app-count ${className}`} aria-hidden>
      {count > 99 ? '99+' : count}
    </span>
  );
}

type ShellNavItemProps = {
  href: string;
  label: string;
  /** Số việc đang chờ (ví dụ phiếu mới trả lời). 0 hoặc bỏ trống thì không hiện. */
  count?: number;
  children: ReactNode;
};

/** Một mục của menu chính trên thanh trên cùng. */
export function ShellNavItem({ href, label, count = 0, children }: ShellNavItemProps) {
  const pathname = usePathname();
  const { meta } = useShell();
  const isActive =
    activeNavHref(pathname, meta.navHrefs.length > 0 ? meta.navHrefs : [href]) === href;
  return (
    <Link
      href={href}
      className="app-nav-item"
      aria-label={count > 0 ? `${label}, ${count} việc mới` : label}
      aria-current={isActive ? 'page' : undefined}
    >
      {children}
      <span>{label}</span>
      <CountBadge count={count} />
    </Link>
  );
}

type ShellDropdownProps = {
  /** Chữ trên nút mở. */
  label: ReactNode;
  /** Tên đọc cho trình đọc màn hình khi chữ trên nút không đủ nghĩa. */
  ariaLabel?: string;
  /** Các trang trong menu: một trang đang mở thì nút được đánh dấu. */
  hrefs?: readonly string[];
  count?: number;
  /** Bên căn mép của bảng thả xuống. */
  align: 'start' | 'end';
  /** Kiểu nút: trên thanh xanh hoặc trên thanh Quản trị nền trắng. */
  tone: 'bar' | 'subbar';
  children: ReactNode;
};

/** Menu thả xuống: bấm mở, bấm ra ngoài, nhấn Escape hoặc chọn một mục thì đóng. */
export function ShellDropdown({
  label,
  ariaLabel,
  hrefs = NO_HREFS,
  count = 0,
  align,
  tone,
  children,
}: ShellDropdownProps) {
  const { open, setOpen, containerRef } = useDismissable();
  const pathname = usePathname();
  const isActive = activeNavHref(pathname, hrefs) !== null;

  return (
    <div ref={containerRef} className="app-dropdown" data-tone={tone}>
      <button
        type="button"
        className="app-dropdown-trigger"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        data-active={isActive ? 'true' : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        {label}
        <CountBadge count={count} />
        <ChevronDown size={18} aria-hidden className="app-dropdown-chevron" />
      </button>
      {open ? (
        <div
          className="app-dropdown-panel"
          data-align={align}
          onClick={(event) => {
            // Đóng ngay khi bấm nút gửi form sẽ gỡ form khỏi trang trước khi trình duyệt gửi, ví dụ Đăng xuất.
            if (event.target instanceof Element && event.target.closest('button[type="submit"]')) {
              return;
            }
            setOpen(false);
          }}
        >
          <DropdownHrefsContext value={hrefs}>{children}</DropdownHrefsContext>
        </div>
      ) : null}
    </div>
  );
}

type ShellDropdownLinkProps = {
  href: string;
  count?: number;
  children: ReactNode;
};

/** Một dòng trong menu thả xuống. Trang đang mở được đánh dấu. */
export function ShellDropdownLink({ href, count = 0, children }: ShellDropdownLinkProps) {
  const pathname = usePathname();
  const hrefs = use(DropdownHrefsContext);
  const isActive = activeNavHref(pathname, hrefs.length > 0 ? hrefs : [href]) === href;
  return (
    <Link href={href} className="app-dropdown-item" aria-current={isActive ? 'page' : undefined}>
      {children}
      <CountBadge count={count} className="ml-auto" />
    </Link>
  );
}
