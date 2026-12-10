import { LogOut, Settings2, UserRound } from 'lucide-react';
import { AppShell } from '@seedgw/ui/app-shell';
import { logoutAction } from '@/server/actions/auth';

type UserMenuProps = {
  fullName: string;
  employeeCode: string;
  /** Lối vào khu Quản trị hệ thống; null khi vai trò không có trang quản trị nào. */
  adminHref: string | null;
  /** Các trang quản trị mở được, để menu sáng khi đang ở khu Quản trị. */
  adminHrefs: readonly string[];
  /** Số việc chờ trong khu Quản trị, ví dụ phiếu hỗ trợ chưa xử lý. */
  adminCount: number;
  pages: ReadonlyArray<{ label: string; href: string }>;
};

/** Chữ cái đầu của tên gọi (từ cuối của họ tên) cho ô tròn trên nút. */
function initial(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  return (words[words.length - 1]?.charAt(0) ?? '').toLocaleUpperCase('vi');
}

/** Tên người dùng ở góc phải thanh xanh, bấm mở Quản trị hệ thống, Hồ sơ của tôi, Đăng xuất (10/12/2026). */
export function UserMenu({
  fullName,
  employeeCode,
  adminHref,
  adminHrefs,
  adminCount,
  pages,
}: UserMenuProps) {
  return (
    <AppShell.Dropdown
      ariaLabel={`Tài khoản ${fullName}`}
      label={
        <>
          <span
            aria-hidden
            className="flex size-8 flex-none items-center justify-center rounded-full bg-surface text-brand"
          >
            {initial(fullName)}
          </span>
          <span className="max-w-48 truncate max-sm:hidden">{fullName}</span>
        </>
      }
      hrefs={adminHrefs}
      count={adminCount}
      align="end"
      tone="bar"
    >
      <AppShell.DropdownNote>
        <span className="block font-bold text-text">{fullName}</span>
        Mã nhân viên {employeeCode}
      </AppShell.DropdownNote>
      <AppShell.DropdownDivider />
      {adminHref ? (
        <AppShell.DropdownLink href={adminHref} count={adminCount}>
          <Settings2 aria-hidden />
          Quản trị hệ thống
        </AppShell.DropdownLink>
      ) : null}
      {pages.map((page) => (
        <AppShell.DropdownLink key={page.href} href={page.href}>
          <UserRound aria-hidden />
          {page.label}
        </AppShell.DropdownLink>
      ))}
      <AppShell.DropdownDivider />
      <form action={logoutAction}>
        <button type="submit" className="app-dropdown-item">
          <LogOut aria-hidden />
          Đăng xuất
        </button>
      </form>
    </AppShell.Dropdown>
  );
}
