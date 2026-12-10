import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ShellDropdown,
  ShellDropdownLink,
  ShellMenuButton,
  ShellNavItem,
  ShellRoot,
} from './app-shell-client';
import { Logo } from './logo';
import { MAIN_CONTENT_ID } from './skip-link';

type SlotProps = { children: ReactNode };

/** Thanh xanh trên cùng: nút ba gạch (dưới 1024 px), logo, menu chính, phần bên phải. */
function TopBar({ homeHref, children }: SlotProps & { homeHref: string }) {
  return (
    <div className="app-topbar">
      <ShellMenuButton />
      <Link href={homeHref} className="app-topbar-brand" aria-label="Về trang chính">
        <Logo variant="white" size="s" />
      </Link>
      {children}
    </div>
  );
}

/** Menu chính. Từ 1024 px nằm ngang trên thanh xanh, nhỏ hơn thành ngăn kéo. */
function TopNav({ children }: SlotProps) {
  return (
    <nav id="app-topnav" className="app-topnav" aria-label="Menu chính">
      {children}
    </nav>
  );
}

/** Phần bên phải thanh xanh, ví dụ menu tên người dùng. */
function TopBarEnd({ children }: SlotProps) {
  return <div className="app-topbar-end">{children}</div>;
}

/** Thanh thứ hai nền trắng của khu Quản trị hệ thống: tên khu và các menu thả xuống theo nhóm chức năng. */
function SubBar({ title, children }: SlotProps & { title: string }) {
  return (
    <nav className="app-subbar" aria-label={title}>
      <span className="app-subbar-title">{title}</span>
      <div className="app-subbar-menus">{children}</div>
    </nav>
  );
}

/** Phần dính trên cùng khi cuộn: thông báo đăng nhập thay (nếu có) và thanh xanh. */
function Header({ children }: SlotProps) {
  return <header className="app-header">{children}</header>;
}

function Content({ children }: SlotProps) {
  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className="min-w-0 flex-1 bg-surface-subtle/50 px-5 pt-5 pb-8 outline-none"
    >
      {children}
    </main>
  );
}

/** Dòng chữ phụ trong menu thả xuống, ví dụ tên và mã người dùng ở đầu menu tên người dùng. */
function DropdownNote({ children }: SlotProps) {
  return <div className="app-dropdown-note">{children}</div>;
}

function DropdownGroupLabel({ children }: SlotProps) {
  return <div className="app-dropdown-group-label">{children}</div>;
}

function DropdownDivider() {
  return <div className="app-dropdown-divider" role="separator" />;
}

export const AppShell = {
  Root: ShellRoot,
  Header,
  TopBar,
  TopNav,
  NavItem: ShellNavItem,
  TopBarEnd,
  SubBar,
  Dropdown: ShellDropdown,
  DropdownLink: ShellDropdownLink,
  DropdownNote,
  DropdownGroupLabel,
  DropdownDivider,
  Content,
};
